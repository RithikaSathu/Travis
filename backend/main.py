from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from json import loads, dumps
from transformers import DistilBertTokenizerFast, DistilBertForSequenceClassification
import torch
import pandas as pd
import os

app = FastAPI()

# CORS for frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Static files for agent dashboard
app.mount("/agent", StaticFiles(directory=os.path.join(os.path.dirname(__file__), "agent")), name="agent")

# Load model and CSV
response_df = pd.read_csv("Responses_new.csv")
intent2id = {cat: idx for idx, cat in enumerate(response_df['category'].unique())}
id2intent = {v: k for k, v in intent2id.items()}

tokenizer = DistilBertTokenizerFast.from_pretrained("qa_model")
model = DistilBertForSequenceClassification.from_pretrained("qa_model")
model.eval()

# WebSocket connections
agent_connection: WebSocket = None
user_connection: WebSocket = None

@app.websocket("/ws/agent")
async def websocket_endpoint(websocket: WebSocket):
    global agent_connection, user_connection

    await websocket.accept()
    client_type = websocket.query_params.get("client_type")
    print(f"✅ WebSocket client connected as: {client_type}")

    if client_type == "agent":
        agent_connection = websocket
    elif client_type == "user":
        user_connection = websocket
    else:
        await websocket.close(code=1008)
        return

    try:
        while True:
            raw = await websocket.receive_text()
            data = loads(raw)

            if data["type"] == "agent_approve" and user_connection:
                await user_connection.send_text(dumps({
                    "type": "model_response",
                    "text": data.get("text", "")
                }))

            elif data["type"] == "agent_message" and user_connection:
                await user_connection.send_text(dumps({
                    "type": "agent_message",
                    "text": data.get("text", "")
                }))

            elif data["type"] == "customer_unsatisfied" and agent_connection:
                await agent_connection.send_text(dumps({
                    "type": "customer_unsatisfied"
                }))

    except WebSocketDisconnect:
        print(f"❌ {client_type} disconnected")
        if client_type == "agent":
            agent_connection = None
        elif client_type == "user":
            user_connection = None

@app.post("/query")
async def query(payload: dict):
    question = payload.get("question") or payload.get("text")
    print("📩 Received question:", question)

    if not question:
        return { "response": "⚠ No query received." }

    try:
        inputs = tokenizer(question, return_tensors="pt", truncation=True, padding=True)
        with torch.no_grad():
            outputs = model(**inputs)

        pred_label_id = torch.argmax(outputs.logits, axis=1).item()
        predicted_category = id2intent.get(pred_label_id, "Unknown")
        row = response_df[response_df['category'] == predicted_category]
        response_text = row['Response'].values[0] if not row.empty else f"No response for {predicted_category}"

        if agent_connection:
            await agent_connection.send_text(dumps({
                "type": "query",
                "query": question,
                "model_response": response_text
            }))

        return { "status": "ok" }

    except Exception as e:
        print(f"❌ Error during model inference: {str(e)}")
        return { "response": "⚠ Error generating response." }

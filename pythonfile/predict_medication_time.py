import firebase_admin
from firebase_admin import credentials, firestore
import pandas as pd
from prophet import Prophet
import numpy as np

# Initialize Firebase
cred = credentials.Certificate("./firestoretestapp-cba0f-firebase-adminsdk-fbsvc-cf8c02427e.json")
firebase_admin.initialize_app(cred)
db = firestore.client()

# Specify user ID
USER_ID = "ZzD2Ilh0Klbhb7yYPPpmV9WYGu92"

# Fetch medication data from Firestore
medications_ref = db.collection("users").document(USER_ID).collection("medications")
medications = list(medications_ref.stream())

if not medications:
    print("No medications found for this user!")
else:
    print(f"Found {len(medications)} medications.")

# Prepare data for Prophet
data = []
for med in medications:
    med_data = med.to_dict()
    if "date" in med_data and "taken" in med_data and "takenTime" in med_data:
        # Combine date and time for better predictions
        datetime_str = f"{med_data['date']} {med_data['takenTime']}"
        data.append({"ds": datetime_str, "y": int(med_data["taken"])})

# Check if there's enough data
if len(data) < 5:
    print("Not enough historical data to generate predictions.")
else:
    # Convert to DataFrame
    df = pd.DataFrame(data)
    df["ds"] = pd.to_datetime(df["ds"])  # Convert to datetime format

    # Train Prophet model
    model = Prophet(daily_seasonality=True, weekly_seasonality=True)
    model.add_seasonality(name="monthly", period=30.5, fourier_order=5)  # Monthly trend
    model.fit(df)

    # Generate future predictions
    future = model.make_future_dataframe(periods=1, freq="D")  # Predict for next day
    forecast = model.predict(future)

    # Get next predicted medication time
    predicted_time = forecast["ds"].iloc[-1]
    predicted_time_str = predicted_time.strftime("%Y-%m-%d %H:%M")

    # Find the most recent medication ID to update
    latest_med = medications[-1].id  # Get the latest medication document ID

    # Update Firestore with the prediction
    db.collection("users").document(USER_ID).collection("medications").document(latest_med).update({
        "predicted_time": predicted_time_str
    })

    print(f"✅ Predicted next medication time: {predicted_time_str}")

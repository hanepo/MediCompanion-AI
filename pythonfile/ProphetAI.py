import firebase_admin
from firebase_admin import credentials, firestore
import pandas as pd
from prophet import Prophet
import numpy as np

# Initialize Firebase
cred = credentials.Certificate("./firestoretestapp-cba0f-firebase-adminsdk-fbsvc-cf8c02427e.json")
firebase_admin.initialize_app(cred)
db = firestore.client()

# Specify the user ID
user_id = "ZzD2Ilh0Klbhb7yYPPpmV9WYGu92"

# Fetch medication data from Firestore
medications_ref = db.collection("users").document(user_id).collection("medications")
medications = list(medications_ref.stream())

if not medications:
    print("No medications found for this user!")
else:
    print(f"Found {len(medications)} medications.")
    for med in medications[:5]:  # Print only the first 5 for readability
        print(med.id, med.to_dict())

# Prepare data for Prophet
data = []
for med in medications:
    med_data = med.to_dict()
    if "date" in med_data and "taken" in med_data:
        data.append({"ds": med_data["date"], "y": int(med_data["taken"])})

# Check if there's enough data
if len(data) < 5:
    print("Not enough historical data to generate predictions.")
else:
    # Convert data to DataFrame
    df = pd.DataFrame(data)
    df["ds"] = pd.to_datetime(df["ds"])

    # Train Prophet model with seasonality
    model = Prophet(daily_seasonality=True, weekly_seasonality=True)
    model.add_seasonality(name="monthly", period=30.5, fourier_order=5)  # Monthly trend
    model.fit(df)

    # Generate future predictions
    future = model.make_future_dataframe(periods=7)
    forecast = model.predict(future)

    # Apply probability transformation
    forecast["probability"] = 1 / (1 + np.exp(-forecast["yhat"]))
    forecast["prediction"] = forecast["probability"].apply(lambda x: 1 if x > 0.5 else 0)

    # Display formatted predictions
    print("\n🔮 **Improved Predicted Medication Adherence** 🔮")
    print(forecast[["ds", "probability", "prediction"]].tail(7))  # Show last 7 predictions

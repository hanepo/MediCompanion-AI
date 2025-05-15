from prophet import Prophet
import pandas as pd

def train_prophet_model(medication_data):
    """Train a Prophet model on medication intake history."""
    df = pd.DataFrame(medication_data)
    df.rename(columns={"date": "ds", "taken": "y"}, inplace=True)
    
    model = Prophet()
    model.fit(df)
    return model

def predict_next_dose(model, days_ahead=1):
    """Predict the next recommended medication time."""
    future = model.make_future_dataframe(periods=days_ahead, freq='D')
    forecast = model.predict(future)
    return forecast[['ds', 'yhat']].iloc[-1]

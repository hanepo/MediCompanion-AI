import firebase_admin
from firebase_admin import credentials, firestore

# Initialize Firebase only once
if not firebase_admin._apps:
    cred = credentials.Certificate("./firestoretestapp-cba0f-firebase-adminsdk-fbsvc-cf8c02427e.json")
    firebase_admin.initialize_app(cred)

db = firestore.client()

def get_medications(user_id):
    medications_ref = db.collection("users").document(user_id).collection("medications")
    return [doc.to_dict() for doc in medications_ref.stream()]

def update_medication_prediction(user_id, medication_id, predicted_time):
    db.collection("users").document(user_id).collection("medications").document(medication_id).update({
        "predicted_time": predicted_time
    })

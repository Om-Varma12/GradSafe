import pandas as pd
import joblib
import numpy as np
import os

BASE_DIR = os.path.dirname(os.path.abspath(__file__))

def doPrediction(hs, ps, extra, sleep, sqp, attend, motivate):
    # Load PI (Performance Index) model and scaler
    model_pi = joblib.load(os.path.join(BASE_DIR, 'PI_Linear_Model.pkl'))
    scaler_pi_x = joblib.load(os.path.join(BASE_DIR, 'PI_X_StandardScaler.pkl'))
    
    # Load GPA model
    model_gpa = joblib.load(os.path.join(BASE_DIR, 'GPA_Linear_Model.pkl'))

    
    # Convert extracurricular activities to binary
    if extra == 'No':
        extra = 0
    elif extra == 'Yes':
        extra = 1

    # Create DataFrame for PI prediction with correct column names
    X_pi = pd.DataFrame([[hs, ps, extra, sleep, sqp, attend, motivate]], 
                        columns=['Hours Studied', 'Previous Scores', 'Extracurricular Activities', 
                                'Sleep Hours', 'Sample Question Papers Practiced', 'Attendance', 'Motivation_Level'])
    
    # Scale the input for PI prediction
    X_pi_scaled = pd.DataFrame(scaler_pi_x.transform(X_pi), columns=X_pi.columns)
    print(f"Scaled PI input: {X_pi_scaled}")

    # Predict Performance Index
    y_pi_pred = model_pi.predict(X_pi_scaled)[0]  # Get scalar value
    
    # Ensure PI is not negative (optional bounds checking)
    if y_pi_pred < 0:
        y_pi_pred = 0
    
    print(f"Predicted PI: {y_pi_pred}")

    # Now predict GPA using only the predicted Performance Index
    # Based on the updated mainForGPA.ipynb, GPA model uses only Performance Index
    X_gpa = np.array([[y_pi_pred]])  # Reshape for single feature input
    
    print(f"GPA input (Performance Index): {X_gpa}")
    
    # Predict GPA (no scaling needed)
    y_gpa_pred = model_gpa.predict(X_gpa)[0]  # Get scalar value
    
    print(f"Predicted GPA: {y_gpa_pred}")

    return y_pi_pred, y_gpa_pred
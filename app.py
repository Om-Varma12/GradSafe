from flask import Flask, render_template, request, jsonify, send_from_directory
import os
import pandas as pd
from LinearReg import doPrediction

app = Flask(
    __name__,
    static_folder="static",
    template_folder="templates"
)


@app.route('/')
def index():
    return render_template('main.html')


@app.route('/process', methods=['POST'])
def process():
    try:
        data = request.get_json()

        if not data:
            return jsonify({
                "error": "No JSON data received",
                "status": "error"
            }), 400

        # Extract and validate data with proper type conversion
        try:
            hours_studied = int(data.get('hours_studied', 0))
            previous_scores = int(data.get('previous_scores', 0))
            extracurricular_activities = str(
                data.get('extracurricular_activities', 'No'))
            sleep_hours = int(data.get('sleep_hours', 0))
            sample_papers = int(data.get('sample_papers', 0))
            attendance = int(data.get('attendance', 0))
            motivation_level = int(data.get('motivation_level', 0))
        except (ValueError, TypeError) as e:
            return jsonify({
                "error": f"Invalid data type in input: {str(e)}",
                "status": "error"
            }), 400

        # Validate ranges
        validation_errors = []

        if not (0 <= hours_studied <= 168):
            validation_errors.append("Hours studied must be between 0 and 168")
        if not (0 <= previous_scores <= 100):
            validation_errors.append(
                "Previous scores must be between 0 and 100")
        if extracurricular_activities not in ['Yes', 'No']:
            validation_errors.append(
                "Extracurricular activities must be 'Yes' or 'No'")
        if not (0 <= sleep_hours <= 24):
            validation_errors.append("Sleep hours must be between 0 and 24")
        if not (0 <= sample_papers <= 100):
            validation_errors.append("Sample papers must be between 0 and 100")
        if not (0 <= attendance <= 100):
            validation_errors.append("Attendance must be between 0 and 100")
        if not (1 <= motivation_level <= 10):
            validation_errors.append(
                "Motivation level must be between 1 and 10")

        if validation_errors:
            return jsonify({
                "error": "Validation errors: " + "; ".join(validation_errors),
                "status": "error"
            }), 400

        print(f"Received data: {data}")  # Debug logging

        # Call prediction function
        y_pi_pred, y_gpa_pred = doPrediction(
            hours_studied,
            previous_scores,
            extracurricular_activities,
            sleep_hours,
            sample_papers,
            attendance,
            motivation_level
        )

        # Debug logging
        print(f"Predictions - PI: {y_pi_pred}, GPA: {y_gpa_pred}")

        # Ensure predictions are valid numbers
        if not isinstance(y_pi_pred, (int, float)) or not isinstance(y_gpa_pred, (int, float)):
            return jsonify({
                "error": "Invalid prediction results from model",
                "status": "error"
            }), 500

        # Apply reasonable bounds to predictions
        y_pi_pred = max(0, min(100, float(y_pi_pred)))  # PI typically 0-100
        y_gpa_pred = max(0, min(4, float(y_gpa_pred)))   # GPA typically 0-4

        return jsonify({
            "performance_index": float(y_pi_pred),
            "gpa": float(y_gpa_pred),
            "status": "success"
        })

    except FileNotFoundError as e:
        print(f"Model file not found: {str(e)}")
        return jsonify({
            "error": "Required model files not found. Please ensure all .pkl files are in the correct directory.",
            "status": "error"
        }), 500

    except Exception as e:
        print(f"Error in /process route: {str(e)}")  # Debug logging
        return jsonify({
            "error": f"Internal server error: {str(e)}",
            "status": "error"
        }), 500


if __name__ == '__main__':
    # Check if required model files exist
    base_dir = os.path.dirname(os.path.abspath(__file__))
    required_files = [
        os.path.join(base_dir, 'PI_Linear_Model.pkl'),
        os.path.join(base_dir, 'PI_X_StandardScaler.pkl'),
        os.path.join(base_dir, 'GPA_Linear_Model.pkl')
    ]

    missing_files = [f for f in required_files if not os.path.exists(f)]
    if missing_files:
        print(f"Warning: Missing required files: {missing_files}")
        print(
            "Please ensure you have run the training notebooks and generated the .pkl files")

    app.run(debug=True, host='0.0.0.0', port=5000)

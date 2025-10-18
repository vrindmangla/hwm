import pandas as pd
import numpy as np
from sklearn.model_selection import train_test_split
from sklearn.ensemble import RandomForestRegressor
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score
import joblib
import matplotlib.pyplot as plt

# --- Step 1: Load dataset ---
import os
import numpy as np
import pandas as pd
import joblib
import matplotlib.pyplot as plt
from sklearn.model_selection import train_test_split
from sklearn.ensemble import RandomForestRegressor
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score

# --- Step 1: Define paths ---
CSV_PATH = "../data/traffic_signal_dataset_final.csv"
MODEL_DIR = "../models"
MODEL_PATH = os.path.join(MODEL_DIR, "traffic_green_model.pkl")

# --- Step 2: Ensure model folder exists ---
os.makedirs(MODEL_DIR, exist_ok=True)

# --- Step 3: Load dataset ---
df = pd.read_csv(CSV_PATH)
print("✅ CSV loaded successfully!")
print(df.head())

print("\nColumns in dataset:", df.columns.tolist())

# --- Step 4: Create cyclical time features ---
if 'hour' in df.columns:
    theta = 2 * np.pi * df['hour'] / 24
    df['sin_time'] = np.sin(theta)
    df['cos_time'] = np.cos(theta)
else:
    print("⚠️ No 'hour' column found — skipping time encoding")

# --- Step 5: Select features and target ---
feature_cols = [col for col in df.columns if col not in ['green_time']]
X = df[feature_cols]
y = df['green_time']

# --- Step 6: Split dataset ---
X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.2, random_state=42
)

# --- Step 7: Train Random Forest model ---
model = RandomForestRegressor(
    n_estimators=200,
    random_state=42,
    max_depth=None,
    min_samples_split=2,
    min_samples_leaf=1,
    n_jobs=-1
)
model.fit(X_train, y_train)

# --- Step 8: Evaluate model ---
y_pred = model.predict(X_test)
mae = mean_absolute_error(y_test, y_pred)
rmse = mean_squared_error(y_test, y_pred, squared=False)
r2 = r2_score(y_test, y_pred)

print("\n📊 Model Performance:")
print(f"MAE:  {mae:.3f} seconds")
print(f"RMSE: {rmse:.3f} seconds")
print(f"R²:   {r2:.3f}")

# --- Step 9: Feature importance ---
importances = model.feature_importances_
fi = pd.DataFrame({
    "Feature": X.columns,
    "Importance": importances
}).sort_values(by="Importance", ascending=False)

print("\n🔍 Feature Importance:")
print(fi)

# --- Step 10: Save trained model ---
joblib.dump({"model": model, "features": X.columns.tolist()}, MODEL_PATH)
print(f"\n✅ Model saved at: {MODEL_PATH}")

# --- Step 11: Optional - visualize feature importance ---
plt.figure(figsize=(6, 4))
plt.barh(fi["Feature"], fi["Importance"], color='skyblue')
plt.gca().invert_yaxis()
plt.title("Feature Importance")
plt.xlabel("Importance")
plt.tight_layout()
plt.show()

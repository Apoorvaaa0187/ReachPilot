
from datasets import load_dataset

print("Downloading Startup India dataset...")

ds = load_dataset("YashJO/startup-india-2026")

df = ds["train"].to_pandas()

df.to_csv("startup_india_dataset.csv", index=False)

print("\nDownload complete!")
print("Rows:", len(df))
print("Columns:", len(df.columns))
print("\nAvailable columns:")
print(df.columns.tolist())

print("\nFirst 5 records:")
print(df.head())

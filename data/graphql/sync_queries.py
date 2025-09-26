import json

def load_json_file(filename):
    """Load a JSON file and return its content as a Python object."""
    with open(filename, 'r', encoding='utf-8') as f:
        return json.load(f)

def save_json_file(data, filename):
    """Save a Python object as JSON to a file with indentation."""
    with open(filename, 'w', encoding='utf-8') as f:
        json.dump(data, f, indent=4)

def load_test_queries(filename):
    """Load a text file containing one query per line."""
    with open(filename, 'r', encoding='utf-8') as f:
        lines = [line.strip() for line in f if line.strip()]
    return lines

def save_test_queries(queries, filename):
    """Write the list of queries to a text file, one per line."""
    with open(filename, 'w', encoding='utf-8') as f:
        for query in queries:
            f.write(query + "\n")

# File paths (adjust these paths if necessary)
cache_file = "graphql_test_cache.json"
plan_file = "plan.json"
queries_file = "test_queries.txt"

# Load the data from files
cache_data = load_json_file(cache_file)     # e.g. dictionary mapping query -> file path or empty string
plan_data = load_json_file(plan_file)       # e.g. dictionary mapping query -> list of steps
test_queries = load_test_queries(queries_file)  # list of queries

# Get the union of queries from all sources
keys_cache = set(cache_data.keys())
keys_plan = set(plan_data.keys())
keys_queries = set(test_queries)

all_keys = keys_cache.union(keys_plan).union(keys_queries)

# Define placeholders
placeholder_cache = ""  # you can change this to "PLACEHOLDER" if needed
placeholder_plan = []   # no steps, so empty list

# Update the cache data: add missing queries with placeholder value
for key in all_keys:
    if key not in cache_data:
        cache_data[key] = placeholder_cache

# Update the plan data: add missing queries with an empty list
for key in all_keys:
    if key not in plan_data:
        plan_data[key] = placeholder_plan

# Update the test queries: if any query in all_keys is missing, add it
updated_test_queries = list(test_queries)  # start with the existing list
for key in all_keys:
    if key not in keys_queries:
        updated_test_queries.append(key)

# Optionally sort the test queries for consistency
updated_test_queries.sort()

# Save the updated files back
save_json_file(cache_data, cache_file)
save_json_file(plan_data, plan_file)
save_test_queries(updated_test_queries, queries_file)

print("Updated files saved.")

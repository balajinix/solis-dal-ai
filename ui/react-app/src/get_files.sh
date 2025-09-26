find . -type f \( -name "*.js" -o -name "prompt.md" \) \
  ! -path "*/__pycache__/*" \
  ! -name ".DS_Store" \
  ! -name "__init__.py" \
  | while read -r file; do
      echo "===== $file ====="
      cat "$file"
      echo ""
    done

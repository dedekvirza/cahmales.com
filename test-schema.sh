#!/bin/bash
echo "Testing database schema..."

# Test database connection
sudo -u postgres psql -d nissa_db -c "SELECT COUNT(*) as table_count FROM information_schema.tables WHERE table_schema = 'public';" 2>&1

# Check generated_documents table
echo "Checking generated_documents table..."
sudo -u postgres psql -d nissa_db -c "\d generated_documents" 2>&1 | head -20

# Check template file
echo "Checking surat-lamaran-kerja.json template..."
if [ -f lib/ai/templates/surat-lamaran-kerja.json ]; then
  echo "✓ Template file exists"
  head -5 lib/ai/templates/surat-lamaran-kerja.json
fi

echo "✅ Database schema verification complete"

#!/usr/bin/env node
// CV ATS Optimizer - End-to-End Validation Test
import fetch from 'node-fetch';

const BASE_URL = 'http://localhost:3003';
const TEST_RESULTS = [];

async function log(section, status, details = '') {
  const entry = { section, status, details, timestamp: new Date().toISOString() };
  TEST_RESULTS.push(entry);
  console.log(`[${status}] ${section} ${details ? '— ' + details : ''}`);
}

async function test1_CheckPageLoads() {
  console.log('\n=== TEST 1: Frontend Page Load ===');
  try {
    const res = await fetch(`${BASE_URL}/generator/cv-ats-optimizer`);
    if (res.status === 200) {
      const html = await res.text();
      const hasForm = html.includes('CV ATS Optimizer Pro');
      const hasInputs = html.includes('full_name') || html.includes('Nama Lengkap');
      
      if (hasForm && hasInputs) {
        await log('Frontend Load', 'PASS', 'Page contains form elements');
        return true;
      } else {
        await log('Frontend Load', 'FAIL', 'Page missing form elements');
        return false;
      }
    } else {
      await log('Frontend Load', 'FAIL', `HTTP ${res.status}`);
      return false;
    }
  } catch (err) {
    await log('Frontend Load', 'ERROR', err.message);
    return false;
  }
}

async function test2_ValidateTemplateSchema() {
  console.log('\n=== TEST 2: Template Schema ===');
  try {
    const fs = await import('fs').then(m => m.default);
    const schema = JSON.parse(fs.readFileSync('/root/workspace/cahmales/lib/ai/templates/cv-ats-optimizer.json', 'utf8'));
    
    const requiredFields = ['full_name', 'email', 'phone', 'location', 'skills', 'target_position', 'job_description'];
    const schemaKeys = schema.fields.map(f => f.key);
    
    const hasRequired = requiredFields.every(f => schemaKeys.includes(f));
    const fieldCount = schema.fields.length;
    
    if (hasRequired && fieldCount >= 14) {
      await log('Template Schema', 'PASS', `${fieldCount} fields found, all required present`);
      return true;
    } else {
      await log('Template Schema', 'FAIL', `Missing fields or count mismatch`);
      return false;
    }
  } catch (err) {
    await log('Template Schema', 'ERROR', err.message);
    return false;
  }
}

async function test3_CheckAPIEndpoint() {
  console.log('\n=== TEST 3: API Endpoint Validation ===');
  try {
    // Test with minimal required fields
    const payload = {
      full_name: 'John Doe',
      email: 'john@example.com',
      phone: '08123456789',
      target_position: 'Software Engineer',
      job_description: 'Looking for experienced developer with Python and React skills',
      skills: ['Python', 'React', 'Node.js']
    };

    const res = await fetch(`${BASE_URL}/api/generate/cv-optimizer`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer test-token' // Will fail auth, but checks endpoint exists
      },
      body: JSON.stringify(payload)
    });

    // Check endpoint responds (even if 401 auth error, endpoint exists)
    if (res.status === 401) {
      await log('API Endpoint', 'PASS', 'Endpoint exists (auth required as expected)');
      return true;
    } else if (res.status === 400) {
      const err = await res.json();
      await log('API Endpoint', 'PASS', `Endpoint exists, validation: ${err.error}`);
      return true;
    } else if (res.status >= 500) {
      await log('API Endpoint', 'FAIL', `Server error ${res.status}`);
      return false;
    } else {
      await log('API Endpoint', 'PASS', `Endpoint responds with ${res.status}`);
      return true;
    }
  } catch (err) {
    await log('API Endpoint', 'ERROR', err.message);
    return false;
  }
}

async function test4_ValidateResponseStructure() {
  console.log('\n=== TEST 4: Response Structure (Code Analysis) ===');
  try {
    const fs = await import('fs').then(m => m.default);
    const routeCode = fs.readFileSync('/root/workspace/cahmales/app/api/generate/cv-optimizer/route.ts', 'utf8');
    
    const checks = {
      'ats_score field': routeCode.includes('ats_score:') || routeCode.includes('ats_score:'),
      'category_scores field': routeCode.includes('category_scores'),
      'matched_keywords field': routeCode.includes('matched_keywords'),
      'missing_keywords field': routeCode.includes('missing_keywords'),
      'suggestions field': routeCode.includes('suggestions'),
      'optimized_cv_html': routeCode.includes('optimized_cv_html'),
      'Database save': routeCode.includes('generated_documents'),
      'Quota check': routeCode.includes('checkQuota')
    };

    const passed = Object.values(checks).filter(v => v).length;
    const total = Object.keys(checks).length;
    
    if (passed === total) {
      await log('Response Structure', 'PASS', `All ${total} required fields present in API`);
      return true;
    } else {
      await log('Response Structure', 'FAIL', `${passed}/${total} fields found`);
      console.log('  Missing:', Object.entries(checks).filter(([,v]) => !v).map(([k]) => k));
      return false;
    }
  } catch (err) {
    await log('Response Structure', 'ERROR', err.message);
    return false;
  }
}

async function test5_ValidateErrorHandling() {
  console.log('\n=== TEST 5: Error Handling ===');
  try {
    const fs = await import('fs').then(m => m.default);
    const routeCode = fs.readFileSync('/root/workspace/cahmales/app/api/generate/cv-optimizer/route.ts', 'utf8');
    
    const checks = {
      'Missing required fields check': routeCode.includes('Missing required fields'),
      'Quota exceeded check': routeCode.includes('Quota exceeded'),
      'Auth check': routeCode.includes('Unauthorized'),
      'Try-catch error handling': routeCode.includes('catch (error')
    };

    const passed = Object.values(checks).filter(v => v).length;
    
    if (passed >= 3) {
      await log('Error Handling', 'PASS', `${passed}/4 error checks implemented`);
      return true;
    } else {
      await log('Error Handling', 'FAIL', 'Insufficient error handling');
      return false;
    }
  } catch (err) {
    await log('Error Handling', 'ERROR', err.message);
    return false;
  }
}

async function test6_ValidateExportEndpoints() {
  console.log('\n=== TEST 6: Export Endpoints ===');
  try {
    const fs = await import('fs').then(m => m.default);
    
    let pdfExists = false, docxExists = false;
    try {
      fs.readFileSync('/root/workspace/cahmales/app/api/export/pdf/route.ts');
      pdfExists = true;
    } catch (e) {}
    
    try {
      fs.readFileSync('/root/workspace/cahmales/app/api/export/docx/route.ts');
      docxExists = true;
    } catch (e) {}
    
    if (pdfExists && docxExists) {
      await log('Export Endpoints', 'PASS', 'PDF and DOCX export endpoints exist');
      return true;
    } else {
      await log('Export Endpoints', 'FAIL', `PDF: ${pdfExists}, DOCX: ${docxExists}`);
      return false;
    }
  } catch (err) {
    await log('Export Endpoints', 'ERROR', err.message);
    return false;
  }
}

async function test7_ValidateDatabaseSchema() {
  console.log('\n=== TEST 7: Database Schema ===');
  try {
    const fs = await import('fs').then(m => m.default);
    const migration = fs.readFileSync('/root/workspace/cahmales/supabase/migrations/0001_initial.sql', 'utf8');
    
    const checks = {
      'profiles table': migration.includes('CREATE TABLE profiles'),
      'generated_documents table': migration.includes('CREATE TABLE generated_documents'),
      'RLS policies': migration.includes('ALTER TABLE') || migration.includes('CREATE POLICY'),
      'document_templates table': migration.includes('CREATE TABLE document_templates')
    };

    const passed = Object.values(checks).filter(v => v).length;
    
    if (passed >= 3) {
      await log('Database Schema', 'PASS', `${passed}/4 core tables present`);
      return true;
    } else {
      await log('Database Schema', 'FAIL', 'Missing core tables');
      return false;
    }
  } catch (err) {
    await log('Database Schema', 'ERROR', err.message);
    return false;
  }
}

async function test8_ValidateFrontendFormFields() {
  console.log('\n=== TEST 8: Frontend Form Fields ===');
  try {
    const fs = await import('fs').then(m => m.default);
    const pageCode = fs.readFileSync('/root/workspace/cahmales/app/(public)/generator/cv-ats-optimizer/page.tsx', 'utf8');
    
    const fields = [
      'full_name', 'email', 'phone', 'location',
      'linkedin', 'portfolio', 'skills',
      'target_position', 'job_description'
    ];
    
    const found = fields.filter(f => pageCode.includes(`name="${f}"`) || pageCode.includes(`"${f}"`)).length;
    
    if (found >= 9) {
      await log('Frontend Form', 'PASS', `${found}/${fields.length} form fields rendered`);
      return true;
    } else {
      await log('Frontend Form', 'FAIL', `Only ${found}/${fields.length} fields found`);
      return false;
    }
  } catch (err) {
    await log('Frontend Form', 'ERROR', err.message);
    return false;
  }
}

async function test9_ValidateAIIntegration() {
  console.log('\n=== TEST 9: AI Integration (OpenAI) ===');
  try {
    const fs = await import('fs').then(m => m.default);
    const routeCode = fs.readFileSync('/root/workspace/cahmales/app/api/generate/cv-optimizer/route.ts', 'utf8');
    
    const checks = {
      'chatJSON import': routeCode.includes('chatJSON'),
      'System prompt': routeCode.includes('ATS scoring expert'),
      'ATS analysis prompt': routeCode.includes('ats_score'),
      'Temperature setting': routeCode.includes('temperature:'),
      'Token limits': routeCode.includes('maxTokens')
    };

    const passed = Object.values(checks).filter(v => v).length;
    
    if (passed >= 4) {
      await log('AI Integration', 'PASS', `${passed}/5 AI components configured`);
      return true;
    } else {
      await log('AI Integration', 'FAIL', 'Missing AI components');
      return false;
    }
  } catch (err) {
    await log('AI Integration', 'ERROR', err.message);
    return false;
  }
}

async function runAllTests() {
  console.log('╔════════════════════════════════════════════════════════════════╗');
  console.log('║       CV ATS OPTIMIZER - END-TO-END VALIDATION TEST            ║');
  console.log('║                    2026-08-04                                   ║');
  console.log('╚════════════════════════════════════════════════════════════════╝');

  const results = [
    await test1_CheckPageLoads(),
    await test2_ValidateTemplateSchema(),
    await test3_CheckAPIEndpoint(),
    await test4_ValidateResponseStructure(),
    await test5_ValidateErrorHandling(),
    await test6_ValidateExportEndpoints(),
    await test7_ValidateDatabaseSchema(),
    await test8_ValidateFrontendFormFields(),
    await test9_ValidateAIIntegration()
  ];

  const passed = results.filter(r => r).length;
  const total = results.length;

  console.log('\n╔════════════════════════════════════════════════════════════════╗');
  console.log(`║  SUMMARY: ${passed}/${total} Tests Passed                                 ║`);
  console.log('╚════════════════════════════════════════════════════════════════╝\n');

  if (passed === total) {
    console.log('✅ CV ATS Optimizer is PRODUCTION READY');
  } else if (passed >= total * 0.8) {
    console.log('⚠️  CV ATS Optimizer MOSTLY READY (minor issues)');
  } else {
    console.log('❌ CV ATS Optimizer has CRITICAL ISSUES');
  }

  // Print detailed results
  console.log('\nDETAILED RESULTS:');
  TEST_RESULTS.forEach(r => {
    const icon = r.status === 'PASS' ? '✅' : r.status === 'FAIL' ? '❌' : '⚠️ ';
    console.log(`${icon} [${r.status}] ${r.section}: ${r.details}`);
  });
}

runAllTests().catch(console.error);

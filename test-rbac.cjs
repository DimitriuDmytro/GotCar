// Automated Security, RBAC & Integration Test Suite for GodCar Platform

const http = require('http');

const API_BASE = 'http://localhost:4000/api';

async function request(url, options = {}) {
  return new Promise((resolve, reject) => {
    const parsed = new URL(url);
    const bodyStr = options.body ? JSON.stringify(options.body) : null;

    const req = http.request(
      {
        hostname: parsed.hostname,
        port: parsed.port,
        path: parsed.pathname + parsed.search,
        method: options.method || 'GET',
        headers: {
          'Content-Type': 'application/json',
          ...(bodyStr ? { 'Content-Length': Buffer.byteLength(bodyStr) } : {}),
          ...(options.headers || {}),
        },
      },
      (res) => {
        let rawData = '';
        res.on('data', (chunk) => (rawData += chunk));
        res.on('end', () => {
          let json = {};
          try {
            json = JSON.parse(rawData);
          } catch (e) {
            json = { raw: rawData };
          }
          resolve({ status: res.statusCode, body: json });
        });
      }
    );

    req.on('error', reject);
    if (bodyStr) req.write(bodyStr);
    req.end();
  });
}

async function runTests() {
  console.log('🧪 Starting GodCar RBAC & Security Test Suite...\n');
  let passed = 0;
  let total = 0;

  function assert(condition, message) {
    total++;
    if (condition) {
      console.log(`✅ [PASS] ${message}`);
      passed++;
    } else {
      console.error(`❌ [FAIL] ${message}`);
    }
  }

  try {
    // 1. Health check
    const health = await request(`${API_BASE}/health`);
    assert(health.status === 200 && health.body.status === 'ok', 'GET /api/health returns 200 OK');

    // 2. User login
    const userLogin = await request(`${API_BASE}/auth/login`, {
      method: 'POST',
      body: { email: 'user@godcar.ua', password: 'UserGodCar2026!' },
    });
    assert(userLogin.status === 200 && userLogin.body.token, 'USER login succeeds');
    const userToken = userLogin.body.token;

    // 3. Admin login
    const adminLogin = await request(`${API_BASE}/auth/login`, {
      method: 'POST',
      body: { email: 'admin@godcar.ua', password: 'GodCarAdmin2026!' },
    });
    assert(adminLogin.status === 200 && adminLogin.body.token, 'ADMIN login succeeds');
    const adminToken = adminLogin.body.token;

    // 4. CRITICAL: USER -> POST /api/listings -> 403 Forbidden (#11, #92, #97)
    const userCreateListing = await request(`${API_BASE}/listings`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${userToken}` },
      body: { title: 'Unauthorized Car by User' },
    });
    assert(userCreateListing.status === 403, 'USER -> POST /api/listings returns 403 Forbidden');

    // 5. CRITICAL: USER -> PATCH /api/listings/any -> 403 Forbidden
    const userPatchListing = await request(`${API_BASE}/listings/test-id`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${userToken}` },
      body: { priceUsd: 1000 },
    });
    assert(userPatchListing.status === 403, 'USER -> PATCH /api/listings/:id returns 403 Forbidden');

    // 6. CRITICAL: USER -> DELETE /api/listings/any -> 403 Forbidden
    const userDeleteListing = await request(`${API_BASE}/listings/test-id`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${userToken}` },
    });
    assert(userDeleteListing.status === 403, 'USER -> DELETE /api/listings/:id returns 403 Forbidden');

    // 7. CRITICAL: ADMIN -> GET /api/settings/brands -> create listing -> SUCCESS
    const brandsRes = await request(`${API_BASE}/settings/brands`);
    const brand = brandsRes.body.brands[0];
    const model = brand.models[0];

    const adminCreateListing = await request(`${API_BASE}/listings`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: {
        brandId: brand.id,
        modelId: model.id,
        year: 2023,
        priceUsd: 55000,
        mileage: 25000,
        bodyType: 'SUV',
        fuelType: 'Бензин',
        engineVolume: '3.0',
        gearbox: 'Автомат',
        driveType: 'Повний',
        color: 'Graphite',
        city: 'Київ',
        region: 'Київська обл.',
        vin: 'WBAJU8100N0V88888',
        description: 'Офіційне авто створене адміністратором через API',
        status: 'PUBLISHED',
      },
    });
    assert(
      adminCreateListing.status === 201 && adminCreateListing.body.listing.id,
      'ADMIN -> POST /api/listings returns 201 Created'
    );
    const createdId = adminCreateListing.body.listing.id;

    // 8. Public Listing Detail
    const publicDetail = await request(`${API_BASE}/listings/${createdId}`);
    assert(publicDetail.status === 200, 'Public GET /api/listings/:id returns 200 OK');

    // 9. Client submission (Sell flow #21)
    const clientSubmission = await request(`${API_BASE}/submissions`, {
      method: 'POST',
      body: {
        name: 'Тарас Шевченко',
        phone: '+380671234567',
        contactMethod: 'TELEGRAM',
        brand: 'Porsche',
        model: 'Macan',
        year: 2021,
        mileage: 35000,
        price: 49000,
        city: 'Київ',
      },
    });
    assert(clientSubmission.status === 201, 'Public client -> POST /api/submissions returns 201 Created');

    // 10. VIN Check service validation
    const badVinCheck = await request(`${API_BASE}/vin/check`, {
      method: 'POST',
      body: { vin: 'SHORT_VIN' },
    });
    assert(badVinCheck.status === 400, 'POST /api/vin/check rejects invalid VIN lengths with 400 Bad Request');

    const validVinCheck = await request(`${API_BASE}/vin/check`, {
      method: 'POST',
      body: { vin: 'WBAJU8100N0V12345' },
    });
    assert(validVinCheck.status === 200, 'POST /api/vin/check with 17 chars returns 200 OK gracefully');

    // Cleanup: ADMIN deletes created test listing
    const adminDelete = await request(`${API_BASE}/listings/${createdId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert(adminDelete.status === 200, 'ADMIN -> DELETE /api/listings/:id succeeds');

    console.log(`\n🎉 Results: ${passed}/${total} tests passed successfully!`);
  } catch (err) {
    console.error('Test execution error:', err);
  }
}

runTests();

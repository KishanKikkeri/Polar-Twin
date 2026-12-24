import assert from 'node:assert/strict'
import { createApiClient } from '../src/services/api/client.js'
import { loadStationTwin } from '../src/services/twin/loadStationTwin.js'

const [baseUrl, origin] = process.argv.slice(2)
if (!baseUrl || !origin) throw Error('Supply API URL and browser origin')
const client = createApiClient({baseUrl, timeoutMs: 100000, fetchImpl: async (url, opts) => {
  const response = await fetch(url, {...opts, headers:{...opts.headers, Origin:origin}})
  assert.equal(response.headers.get('access-control-allow-origin'), origin)
  return response
}})
assert.equal((await client.getHealth()).database.status,'ok')
for (const id of ['maitri','bharati']) {
  const twin = await loadStationTwin(client,id)
  assert.equal(twin.connection,'connected',JSON.stringify(twin.errors))
  assert.ok(twin.station && twin.assets?.length)
  const readings = await client.getStationTelemetry(id,{range:'30d'})
  assert.ok(readings.length && readings.every(r=>r.provenance))
  console.log(id,twin.connection,twin.assets.length,readings.length)
}

const baseUrl = (import.meta.env?.VITE_API_BASE_URL?.trim() || '/api').replace(/\/+$/, '');

export class ApiError extends Error {
  constructor(message, { status = 0, code, details = [] } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

async function request(path, { method = 'GET', body, signal } = {}) {
  const headers = { Accept: 'application/json' };

  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  try {
    const response = await fetch(`${baseUrl}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal,
    });

    const isJson = response.headers.get('content-type')?.includes('application/json');
    const data = isJson ? await response.json() : null;

    if (!response.ok) {
      throw new ApiError(data?.error || `The API request failed (HTTP ${response.status}).`, {
        status: response.status,
        code: data?.code,
        details: Array.isArray(data?.details) ? data.details : [],
      });
    }

    if (!isJson && response.status !== 204) {
      throw new ApiError('The API returned an unexpected response.', { status: response.status });
    }

    return data;
  } catch (error) {
    if (error.name === 'AbortError' || error instanceof ApiError) {
      throw error;
    }

    if (error instanceof SyntaxError) {
      throw new ApiError('The API returned invalid JSON.');
    }

    throw new ApiError('Could not reach the API. Check that the backend is running.');
  }
}

export const api = {
  listAssets: (signal) => request('/assets', { signal }),
  listAssetCategories: (signal) => request('/assets/categories', { signal }),
  listEmployees: (signal) => request('/employees', { signal }),
  createAsset: (asset) => request('/assets', { method: 'POST', body: asset }),
  createEmployee: (employee) => request('/employees', { method: 'POST', body: employee }),
  updateEmployee: (id, employee) => request(`/employees/${id}`, { method: 'PUT', body: employee }),
  deleteEmployee: (id) => request(`/employees/${id}`, { method: 'DELETE' }),
  getAsset: (id, signal) => request(`/assets/${id}`, { signal }),
  updateAsset: (id, asset) => request(`/assets/${id}`, { method: 'PUT', body: asset }),
  deleteAsset: (id) => request(`/assets/${id}`, { method: 'DELETE' }),
  getAssetHistory: (id, signal) => request(`/assets/${id}/history`, { signal }),
  applyAssetAction: (id, action, input) => request(`/assets/${id}/${action}`, { method: 'POST', body: input }),
};

function success(res, message, data = undefined, meta = undefined, status = 200) {
  // Format response sukses biar frontend gampang parse: { success, message, data?, meta? }
  const payload = {
    success: true,
    message
  };

  // data itu opsional
  if (data !== undefined) payload.data = data;
  // meta itu opsional (misal paging/extra info)
  if (meta !== undefined) payload.meta = meta;

  return res.status(status).json(payload);
}

function error(res, message, code = 'ERROR', status = 500, details = undefined) {
  // Format response error biar seragam: { success:false, message, error:{code, details?} }
  const payload = {
    success: false,
    message,
    error: {
      code
    }
  };

  // details itu opsional (biar gak selalu ngirim stack/extra)
  if (details !== undefined) {
    payload.error.details = details;
  }

  return res.status(status).json(payload);
}

module.exports = {
  success,
  error
};


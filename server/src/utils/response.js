export const successResponse = (res, statusCode, data, message = "Success", meta = null) => {
  const response = {
    success: true,
    message,
    data,
  };

  if (meta) {
    response.meta = meta;
  }

  return res.status(statusCode).json(response);
};

export const ok = (res, data, message = "Success", meta = null) => {
  return successResponse(res, 200, data, message, meta);
};

export const created = (res, data, message = "Created") => {
  return successResponse(res, 201, data, message);
};

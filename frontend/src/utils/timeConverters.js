export const ALTURA_HORA_2D = 96;
export const UNIDADES_HORA_3D = 1.0;

export const pxToHora = (top) => {
  const horaBase = 7;
  const totalHoras = (top || 0) / ALTURA_HORA_2D;
  const horas = Math.floor(horaBase + totalHoras);
  const minutos = Math.round((totalHoras % 1) * 60);
  return `${String(horas).padStart(2, '0')}:${String(minutos).padStart(2, '0')}`;
};

export const unitsToHora = (y3D) => {
  const horaBase = 7;
  // En 3D, si Y aumenta, el tiempo sube. Invertimos si es necesario.
  const totalHoras = Math.abs(y3D) / UNIDADES_HORA_3D;
  const horas = Math.floor(horaBase + totalHoras);
  const minutos = Math.round((totalHoras % 1) * 60);
  return `${String(horas).padStart(2, '0')}:${String(minutos).padStart(2, '0')}`;
};

export const sumarMinutos = (horaStr, minutos) => {
  const [h, m] = horaStr.split(':').map(Number);
  const total = h * 60 + m + minutos;
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
};
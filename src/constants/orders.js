export const ITEM_TYPE = "ORDER";

export const STATUS_COLORS = {
  Nowe: "#007BFF",
  Spakowano: "#FFC107",
  Wysłano: "#17A2B8",
  Dostarczono: "#28A745",
  DEFAULT: "#6C757D",
};

export const getStatusColor = (status) => {
  return STATUS_COLORS[status] || STATUS_COLORS.DEFAULT;
};

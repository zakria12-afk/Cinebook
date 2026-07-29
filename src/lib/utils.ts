export function paisaToPkr(paisa: number) {
  return Math.round(paisa / 100);
}

/** Ticket prices are stored as paisa (PKR × 100). */
export function formatMoney(cents: number) {
  return new Intl.NumberFormat("en-PK", {
    style: "currency",
    currency: "PKR",
    maximumFractionDigits: 0,
  }).format(cents / 100);
}

export function formatPkr(rupees: number) {
  return new Intl.NumberFormat("en-PK", {
    style: "currency",
    currency: "PKR",
    maximumFractionDigits: 0,
  }).format(rupees);
}

export function formatShowtime(date: Date | string) {
  const d = typeof date === "string" ? new Date(date) : date;
  return new Intl.DateTimeFormat("en-PK", {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(d);
}

export function formatShowDate(date: Date | string) {
  const d = typeof date === "string" ? new Date(date) : date;
  return new Intl.DateTimeFormat("en-PK", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  }).format(d);
}

export function formatShowTime(date: Date | string) {
  const d = typeof date === "string" ? new Date(date) : date;
  return new Intl.DateTimeFormat("en-PK", {
    hour: "numeric",
    minute: "2-digit",
  }).format(d);
}

export function seatLabel(rowIndex: number, colIndex: number) {
  return `${String.fromCharCode(65 + rowIndex)}${colIndex + 1}`;
}

export function buildSeatGrid(rows: number, cols: number) {
  const grid: string[][] = [];
  for (let r = 0; r < rows; r++) {
    const row: string[] = [];
    for (let c = 0; c < cols; c++) {
      row.push(seatLabel(r, c));
    }
    grid.push(row);
  }
  return grid;
}

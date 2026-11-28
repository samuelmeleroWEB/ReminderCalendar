export function dateKey(date = new Date()): string {
    const year = String(date.getFullYear()).padStart(4, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

export function localDate(key: string): Date {
    return new Date(`${key}T12:00:00`);
}

export function isDateKey(key: string | null): key is string {
    return !!key && /^\d{4}-\d{2}-\d{2}$/.test(key) && dateKey(localDate(key)) === key;
}

export function offsetDays(date: Date, offset: number): Date {
    const result = new Date(date);
    result.setDate(result.getDate() + offset);
    return result;
}

export function offsetMonths(date: Date, offset: number, day = date.getDate()): Date {
    const result = new Date(date);
    result.setDate(1);
    result.setMonth(result.getMonth() + offset);
    const last = new Date(result);
    last.setMonth(last.getMonth() + 1, 0);
    result.setDate(Math.min(day, last.getDate()));
    return result;
}

export function timeKey(date = new Date()): string {
    return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}

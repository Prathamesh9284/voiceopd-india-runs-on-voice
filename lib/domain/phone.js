// Last 10 digits, so "+91 98765 43210" and "9876543210" are the same person.
export const phoneKey = (phone) => phone.replace(/\D/g, '').slice(-10);

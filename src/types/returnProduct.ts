export interface searchReturnProduct {
    paymentDate: string;
    invoice: string;
    customerName: string;
}

export interface getReturnProduct{
    paymentDate: string;
    invoice: string;
    customerName: string;
    productName: string;
    unitName: string;
    returnQuantity: number | string;
    returnPrice: number | string;
    returnDate: string;
}

export interface getReturnProduct{
    paymentDate: string;
    invoice: string;
    customerName: string;
    productName: string;
    unitName: string;
    returnQuantity: number | string;
    returnPrice: number | string;
    returnDate: string;
}

export interface requestReturnProduct{
    invoice: string;
    productId: number;
    returnQuantity: number;
    returnPrice: number;
}
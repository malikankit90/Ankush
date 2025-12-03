
'use server';

import type { Order, User } from './types';
import axios from 'axios';

const SHIPROCKET_API_URL = 'https://apiv2.shiprocket.in/v1/external';

async function getAuthToken(): Promise<string> {
    if (!process.env.SHIPROCKET_EMAIL || !process.env.SHIPROCKET_PASSWORD) {
        throw new Error('Shiprocket credentials are not set in environment variables.');
    }
    try {
        const response = await axios.post(`${SHIPROCKET_API_URL}/auth/login`, {
            email: process.env.SHIPROCKET_EMAIL,
            password: process.env.SHIPROCKET_PASSWORD
        });
        if (response.data && response.data.token) {
            return response.data.token;
        } else {
            throw new Error('Failed to get Shiprocket auth token.');
        }
    } catch (error: any) {
        console.error('Shiprocket auth error:', error.response?.data || error.message);
        throw new Error(`Shiprocket auth failed: ${error.response?.data?.message || error.message}`);
    }
}

/**
 * Creates an order in Shiprocket from an application order.
 * @param order The order object from your application.
 * @param customer The user object for the customer.
 * @returns The Shiprocket order creation response.
 */
export async function createShiprocketOrder(order: Order, customer: User) {
    try {
        const token = await getAuthToken();

        const shiprocketOrder = {
            order_id: order.id,
            order_date: order.createdAt.toDate().toISOString().split('T')[0],
            pickup_location: 'Primary', // Assuming you have a default pickup location named "Primary"
            billing_customer_name: order.shippingAddress.name,
            billing_last_name: '', // Shiprocket requires last name, using empty for now
            billing_address: order.shippingAddress.address,
            billing_city: order.shippingAddress.city,
            billing_pincode: order.shippingAddress.zip,
            billing_state: 'Maharashtra', // This might need to be dynamic based on address
            billing_country: order.shippingAddress.country,
            billing_email: customer.email || 'customer@example.com',
            billing_phone: customer.phoneNumber || '9999999999', // A valid phone number is required
            shipping_is_billing: true,
            order_items: order.items.map(item => ({
                name: item.name,
                sku: item.sku,
                units: item.quantity,
                selling_price: item.price,
                hsn: '' // Harmonized System of Nomenclature code, can be added later
            })),
            payment_method: order.paymentMethod === 'cod' ? 'COD' : 'Prepaid',
            sub_total: order.total,
            length: 10, // These are placeholder dimensions in cm
            breadth: 10,
            height: 10,
            weight: 0.5 // Placeholder weight in kg
        };

        const response = await axios.post(
            `${SHIPROCKET_API_URL}/orders/create/adhoc`,
            shiprocketOrder,
            {
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                }
            }
        );
        
        // Based on Shiprocket's API, a successful creation returns 200
        // but let's check the payload for details.
        if (response.status !== 200 || (response.data && response.data.status_code !== 200)) {
             console.error('Shiprocket API Error:', response.data);
             // The actual error message from Shiprocket is often in `response.data.message`
             const errorMessage = response.data?.message || 'Unknown Shiprocket API error';
             throw new Error(`Shiprocket Error: ${errorMessage}`);
        }

        return response.data;

    } catch (error: any) {
        console.error('Failed to create Shiprocket order:', error.response?.data || error.message);
        // Bubble up a more user-friendly error message
        const apiErrors = error.response?.data?.errors;
        let errorMessage = 'Failed to process shipment.';
        if (apiErrors && Object.keys(apiErrors).length > 0) {
           errorMessage = Object.values(apiErrors).flat().join(' ');
        } else {
           errorMessage = error.response?.data?.message || error.message;
        }
        throw new Error(`Shiprocket Error: ${errorMessage}`);
    }
}

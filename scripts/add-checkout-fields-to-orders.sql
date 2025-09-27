-- Add missing fields to orders table for complete checkout functionality
ALTER TABLE orders 
ADD COLUMN IF NOT EXISTS billing_address TEXT,
ADD COLUMN IF NOT EXISTS shipping_address TEXT,
ADD COLUMN IF NOT EXISTS client_type VARCHAR(20) DEFAULT 'individual',
ADD COLUMN IF NOT EXISTS company_name TEXT,
ADD COLUMN IF NOT EXISTS vat_number VARCHAR(50),
ADD COLUMN IF NOT EXISTS delivery_method VARCHAR(50) DEFAULT 'standard',
ADD COLUMN IF NOT EXISTS payment_method VARCHAR(50),
ADD COLUMN IF NOT EXISTS payment_status VARCHAR(20) DEFAULT 'pending',
ADD COLUMN IF NOT EXISTS subtotal NUMERIC(10,2),
ADD COLUMN IF NOT EXISTS discount_amount NUMERIC(10,2) DEFAULT 0,
ADD COLUMN IF NOT EXISTS tax_amount NUMERIC(10,2) DEFAULT 0,
ADD COLUMN IF NOT EXISTS shipping_cost NUMERIC(10,2) DEFAULT 0;

-- Add indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_orders_payment_status ON orders(payment_status);
CREATE INDEX IF NOT EXISTS idx_orders_client_type ON orders(client_type);
CREATE INDEX IF NOT EXISTS idx_orders_delivery_method ON orders(delivery_method);

-- Add comments for documentation
COMMENT ON COLUMN orders.billing_address IS 'Customer billing address';
COMMENT ON COLUMN orders.shipping_address IS 'Customer shipping address';
COMMENT ON COLUMN orders.client_type IS 'Type of client: individual or business';
COMMENT ON COLUMN orders.company_name IS 'Company name for business clients';
COMMENT ON COLUMN orders.vat_number IS 'VAT number for business clients';
COMMENT ON COLUMN orders.delivery_method IS 'Delivery method chosen by customer';
COMMENT ON COLUMN orders.payment_method IS 'Payment method used';
COMMENT ON COLUMN orders.payment_status IS 'Current payment status';
COMMENT ON COLUMN orders.subtotal IS 'Order subtotal before tax and shipping';
COMMENT ON COLUMN orders.discount_amount IS 'Total discount applied';
COMMENT ON COLUMN orders.tax_amount IS 'Tax amount calculated';
COMMENT ON COLUMN orders.shipping_cost IS 'Shipping cost for the order';

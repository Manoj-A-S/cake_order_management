/*
  # Cake Order Management System - Initial Schema

  ## Tables

  ### customers
  - id (uuid, primary key)
  - name (text) - Customer full name
  - email (text, unique) - Customer email
  - phone (text) - Customer phone number
  - created_at (timestamptz)

  ### orders
  - id (uuid, primary key)
  - customer_id (uuid, FK -> customers)
  - order_number (text, unique) - Human-readable order ID e.g. ORD-0001
  - status (text) - pending | confirmed | in_progress | ready | delivered | cancelled
  - cake_flavor (text) - Cake flavor
  - cake_size (text) - e.g. 6", 8", 10", tiered
  - frosting_type (text) - e.g. buttercream, fondant, ganache
  - filling (text) - Optional filling description
  - design_notes (text) - Custom design instructions
  - inscription (text) - Text to write on cake
  - servings (int) - Number of servings
  - price (numeric) - Order price
  - deposit_paid (numeric) - Deposit amount paid
  - due_date (date) - When the cake is needed
  - pickup_or_delivery (text) - pickup | delivery
  - delivery_address (text) - If delivery
  - internal_notes (text) - Staff-only notes
  - created_at (timestamptz)
  - updated_at (timestamptz)

  ## Security
  - RLS enabled on both tables
  - Policies allow authenticated users full access (bakery staff)
*/

-- customers table
CREATE TABLE IF NOT EXISTS customers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL DEFAULT '',
  email text UNIQUE NOT NULL DEFAULT '',
  phone text NOT NULL DEFAULT '',
  created_at timestamptz DEFAULT now()
);

ALTER TABLE customers ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can view customers"
  ON customers FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can insert customers"
  ON customers FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Authenticated users can update customers"
  ON customers FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Authenticated users can delete customers"
  ON customers FOR DELETE
  TO authenticated
  USING (true);

-- orders table
CREATE TABLE IF NOT EXISTS orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id uuid REFERENCES customers(id) ON DELETE SET NULL,
  order_number text UNIQUE NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'pending',
  cake_flavor text NOT NULL DEFAULT '',
  cake_size text NOT NULL DEFAULT '',
  frosting_type text NOT NULL DEFAULT '',
  filling text NOT NULL DEFAULT '',
  design_notes text NOT NULL DEFAULT '',
  inscription text NOT NULL DEFAULT '',
  servings integer NOT NULL DEFAULT 0,
  price numeric(10,2) NOT NULL DEFAULT 0,
  deposit_paid numeric(10,2) NOT NULL DEFAULT 0,
  due_date date,
  pickup_or_delivery text NOT NULL DEFAULT 'pickup',
  delivery_address text NOT NULL DEFAULT '',
  internal_notes text NOT NULL DEFAULT '',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE orders ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can view orders"
  ON orders FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can insert orders"
  ON orders FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Authenticated users can update orders"
  ON orders FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Authenticated users can delete orders"
  ON orders FOR DELETE
  TO authenticated
  USING (true);

-- Auto-update updated_at trigger
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER orders_updated_at
  BEFORE UPDATE ON orders
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at();

-- Sequence for order numbers
CREATE SEQUENCE IF NOT EXISTS order_number_seq START 1;

-- Function to generate order numbers
CREATE OR REPLACE FUNCTION generate_order_number()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.order_number = '' THEN
    NEW.order_number = 'ORD-' || LPAD(nextval('order_number_seq')::text, 4, '0');
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER set_order_number
  BEFORE INSERT ON orders
  FOR EACH ROW
  EXECUTE FUNCTION generate_order_number();

-- Seed some sample data for demo
INSERT INTO customers (name, email, phone) VALUES
  ('Sarah Mitchell', 'sarah.mitchell@email.com', '(555) 234-5678'),
  ('James Thompson', 'james.t@email.com', '(555) 345-6789'),
  ('Elena Rodriguez', 'elena.r@email.com', '(555) 456-7890'),
  ('Michael Chen', 'mchen@email.com', '(555) 567-8901'),
  ('Olivia Park', 'olivia.park@email.com', '(555) 678-9012')
ON CONFLICT (email) DO NOTHING;

-- Seed sample orders
DO $$
DECLARE
  c1 uuid; c2 uuid; c3 uuid; c4 uuid; c5 uuid;
BEGIN
  SELECT id INTO c1 FROM customers WHERE email = 'sarah.mitchell@email.com';
  SELECT id INTO c2 FROM customers WHERE email = 'james.t@email.com';
  SELECT id INTO c3 FROM customers WHERE email = 'elena.r@email.com';
  SELECT id INTO c4 FROM customers WHERE email = 'mchen@email.com';
  SELECT id INTO c5 FROM customers WHERE email = 'olivia.park@email.com';

  INSERT INTO orders (customer_id, status, cake_flavor, cake_size, frosting_type, filling, design_notes, inscription, servings, price, deposit_paid, due_date, pickup_or_delivery) VALUES
    (c1, 'confirmed', 'Vanilla Bean', '8"', 'Buttercream', 'Raspberry Jam', 'Floral design with pink roses', 'Happy Birthday Emma!', 16, 120.00, 60.00, CURRENT_DATE + 5, 'pickup'),
    (c2, 'in_progress', 'Chocolate Fudge', '10"', 'Ganache', 'Chocolate Mousse', 'Two-tier wedding style, white with gold accents', 'Mr. & Mrs. Thompson', 30, 280.00, 140.00, CURRENT_DATE + 3, 'delivery'),
    (c3, 'pending', 'Red Velvet', '6"', 'Cream Cheese', 'Vanilla Custard', 'Simple elegant design, navy blue', 'Congrats Class of 2026!', 10, 85.00, 0.00, CURRENT_DATE + 8, 'pickup'),
    (c4, 'ready', 'Lemon Zest', '8"', 'Swiss Meringue', 'Lemon Curd', 'Minimalist, white with yellow accents', 'Happy Anniversary!', 16, 130.00, 65.00, CURRENT_DATE + 1, 'pickup'),
    (c5, 'delivered', 'Carrot Cake', '12"', 'Cream Cheese', 'Spiced Carrot', 'Rustic naked cake style with flowers', 'Happy 50th Birthday!', 40, 320.00, 320.00, CURRENT_DATE - 2, 'delivery')
  ;
END $$;

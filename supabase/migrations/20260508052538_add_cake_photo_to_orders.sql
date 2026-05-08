/*
  # Add cake photo storage to orders

  ## Changes
  - Add `cake_photo_url` column to orders table for storing cake reference photos
  - Photos are stored in Supabase Storage, this column stores the public URL
  - Enables bakery staff to attach reference photos when creating/editing orders

  ## Security Notes
  - RLS policies remain unchanged (authenticated access)
  - Storage bucket will need separate RLS policies for uploads
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'orders' AND column_name = 'cake_photo_url'
  ) THEN
    ALTER TABLE orders ADD COLUMN cake_photo_url text DEFAULT '';
  END IF;
END $$;

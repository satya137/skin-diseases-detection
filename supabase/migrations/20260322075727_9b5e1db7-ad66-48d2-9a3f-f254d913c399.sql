-- Create scans table for storing skin analysis results
CREATE TABLE public.scans (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  image_url TEXT NOT NULL,
  image_path TEXT NOT NULL,
  diagnosis TEXT,
  confidence NUMERIC,
  description TEXT,
  recommendations TEXT[],
  severity TEXT CHECK (severity IN ('low', 'moderate', 'high', 'critical')),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'analyzing', 'completed', 'failed')),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.scans ENABLE ROW LEVEL SECURITY;

-- Users can only see their own scans
CREATE POLICY "Users can view their own scans" ON public.scans
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own scans" ON public.scans
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own scans" ON public.scans
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own scans" ON public.scans
  FOR DELETE USING (auth.uid() = user_id);

-- Timestamp trigger
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

CREATE TRIGGER update_scans_updated_at
  BEFORE UPDATE ON public.scans
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Storage bucket for skin images
INSERT INTO storage.buckets (id, name, public) VALUES ('skin-images', 'skin-images', true);

CREATE POLICY "Users can upload their own skin images" ON storage.objects
  FOR INSERT WITH CHECK (bucket_id = 'skin-images' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Skin images are publicly readable" ON storage.objects
  FOR SELECT USING (bucket_id = 'skin-images');

CREATE POLICY "Users can delete their own skin images" ON storage.objects
  FOR DELETE USING (bucket_id = 'skin-images' AND auth.uid()::text = (storage.foldername(name))[1]);
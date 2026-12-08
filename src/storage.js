// Responsável: Igor (eu mermo)
//Upload dos prints das análises para o Supabase Storage.
import 'dotenv/config';
import { createClient } from '@supabase/supabase-js';

const BUCKET = 'prints';

const supabase = createClient(process.env.STORAGE_URL, process.env.STORAGE_KEY, {
  auth: { persistSession: false },
});

/**
 * Salva o print de uma análise e devolve o link público da imagem.
 * @param {string} analiseId
 * @param {Uint8Array} imagem  PNG devolvido pelo page.screenshot() do Puppeteer
 * @returns {Promise<string>} URL pública
 */
export async function salvarPrint(analiseId, imagem) {
  const caminho = `${analiseId}.png`;

  const { error } = await supabase.storage
    .from(BUCKET)
    .upload(caminho, imagem, { contentType: 'image/png', upsert: true });

  if (error) {
    throw new Error(`Não foi possível salvar o print: ${error.message}`);
  }

  const { data } = supabase.storage.from(BUCKET).getPublicUrl(caminho);
  return data.publicUrl;
}
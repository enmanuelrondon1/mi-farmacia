import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  let texto = '';
  let idiomaDestino = 'es';

  try {
    const body = await request.json();
    texto = body.texto || '';
    idiomaDestino = body.idiomaDestino || 'es';

    if (!texto || texto === 'No disponible') {
      return NextResponse.json({ traduccion: texto });
    }

    // Procesamos el texto (máx 5000 chars recomendado)
    const textoProcesado = texto.substring(0, 5000);

    // Dividir en chunks para textos largos (mejor estabilidad con textos de OpenFDA)
    const chunks = textoProcesado.match(/.{1,1000}/g) || [textoProcesado];
    let traduccionCompleta = '';

    for (const chunk of chunks) {
      if (chunk.trim() === '') continue;  // Saltar chunks vacíos

      const response = await fetch('https://translate.argosopentech.com/translate', {
        method: 'POST',
        body: JSON.stringify({
          q: chunk.trim(),
          source: 'auto',
          target: idiomaDestino,
          format: 'text'
        }),
        headers: { 'Content-Type': 'application/json' }
      });

      if (response.ok) {
        const data = await response.json();
        traduccionCompleta += (data.translatedText || chunk) + ' ';
      } else {
        console.error('Error en chunk:', response.status);
        traduccionCompleta += chunk + ' ';  // Fallback por chunk
      }
    }

    return NextResponse.json({ 
      traduccion: traduccionCompleta.trim() || texto 
    });

  } catch (error) {
    console.error('Error en traducción:', error);
    return NextResponse.json({ traduccion: texto || 'Error en traducción' });
  }
}
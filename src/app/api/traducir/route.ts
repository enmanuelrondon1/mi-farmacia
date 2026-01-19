import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  try {
    const { texto } = await request.json();

    if (!texto) {
      return NextResponse.json(
        { error: 'Texto requerido' },
        { status: 400 }
      );
    }

    // Truncar a 500 caracteres para MyMemory
    const textoTruncado = texto.length > 500 ? texto.substring(0, 500) + '...' : texto;

    console.log(`🔄 Traduciendo texto: ${textoTruncado.substring(0, 50)}...`);

    // Hacer la solicitud a la API de traducción de Google
    const response = await fetch('https://api.mymemory.translated.net/get', {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
      },
    });

    // Construir la URL con los parámetros
    const url = new URL('https://api.mymemory.translated.net/get');
    url.searchParams.append('q', textoTruncado);
    url.searchParams.append('langpair', 'en|es');

    const traductionResponse = await fetch(url.toString());

    if (!traductionResponse.ok) {
      throw new Error('Error en la API de traducción');
    }

    const data = await traductionResponse.json();

    if (data.responseStatus !== 200) {
      console.warn('⚠️ Error en traducción:', data.responseDetails);
      // Si falla la traducción, devolver el texto original
      return NextResponse.json({
        traduccion: texto,
        original: texto,
        conError: true
      });
    }

    const textTraducido = data.responseData.translatedText;

    console.log(`✅ Traducción completada: ${textTraducido.substring(0, 50)}...`);

    return NextResponse.json({
      traduccion: textTraducido,
      original: texto,
      conError: false
    });

  } catch (error) {
    console.error('❌ Error en traducción:', error);
    return NextResponse.json(
      { 
        error: 'Error al traducir el texto',
        details: String(error)
      },
      { status: 500 }
    );
  }
}
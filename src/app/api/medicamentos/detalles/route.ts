// src/app/api/medicamentos/detalles/route.ts
import { NextResponse } from 'next/server';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const nregistro = searchParams.get('nregistro');
  const fuente = searchParams.get('fuente');
  let setId = searchParams.get('setId'); // Nuevo parámetro para OpenFDA
  
  console.log(`📍 Parámetros recibidos:`, { nregistro, fuente, setId });

  if (!nregistro || !fuente) {
    return NextResponse.json({ error: 'Parámetros requeridos' }, { status: 400 });
  }

  try {
    if (fuente === 'CIMA') {
      console.log(`📍 Obteniendo detalles de CIMA para nregistro: ${nregistro}`);
      
      const response = await fetch(
        `https://cima.aemps.es/cima/rest/medicamento?nregistro=${nregistro}`
      );

      if (response.ok) {
        const data = await response.json();
        
        // Intentar obtener la ficha técnica
        let fichaTecnicaHTML = '';
        try {
          const ftResponse = await fetch(
            `https://cima.aemps.es/cima/dochtml/ft/${nregistro}/FichaTecnica.html`
          );
          if (ftResponse.ok) {
            fichaTecnicaHTML = await ftResponse.text();
          }
        } catch (err) {
          console.error('Error al obtener ficha técnica:', err);
        }

        console.log(`✅ Detalles de CIMA obtenidos correctamente`);
        return NextResponse.json({
          medicamento: data,
          fichaTecnicaHTML
        });
      } else {
        console.log(`❌ CIMA respondió con status: ${response.status}`);
        return NextResponse.json({ error: 'No encontrado en CIMA' }, { status: 404 });
      }
    } 
    else if (fuente === 'OpenFDA') {
      console.log(`📍 Obteniendo detalles de OpenFDA`);
      
      // Si tenemos setId, usarlo directamente (PRIMERA OPCIÓN)
      if (setId && setId.trim()) {
        console.log(`📍 Intentando con setId: ${setId}`);
        try {
          const response = await fetch(
            `https://api.fda.gov/drug/label.json?search=set_id:"${setId}"&limit=1`
          );

          console.log(`OpenFDA (setId): ${response.status}`);
          
          if (response.ok) {
            const data = await response.json();
            if (data.results && data.results.length > 0) {
              console.log(`✅ Detalles de OpenFDA obtenidos correctamente con setId`);
              return NextResponse.json({
                medicamento: data.results[0]
              });
            }
          }
        } catch (err) {
          console.log(`Error con setId:`, err);
        }
      }

      // Si no tenemos setId o falla, intentar buscar por nombre (SEGUNDA OPCIÓN)
      console.log(`📍 Buscando por nombre en OpenFDA: ${nregistro}`);
      try {
        const response = await fetch(
          `https://api.fda.gov/drug/label.json?search=openfda.generic_name:"${encodeURIComponent(nregistro)}" OR openfda.brand_name:"${encodeURIComponent(nregistro)}"&limit=1`
        );

        console.log(`OpenFDA (nombre): ${response.status}`);
        
        if (response.ok) {
          const data = await response.json();
          if (data.results && data.results.length > 0) {
            console.log(`✅ Detalles de OpenFDA obtenidos correctamente con nombre`);
            return NextResponse.json({
              medicamento: data.results[0]
            });
          }
        }
      } catch (err) {
        console.log(`Error buscando por nombre:`, err);
      }

      return NextResponse.json({ error: 'No encontrado en OpenFDA' }, { status: 404 });
    }

    return NextResponse.json({ error: 'Fuente no reconocida' }, { status: 400 });

  } catch (error) {
    console.error('❌ Error al obtener detalles:', error);
    return NextResponse.json(
      { error: 'Error al obtener detalles', details: String(error) },
      { status: 500 }
    );
  }
}
import { NextResponse } from 'next/server';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const nombre = searchParams.get('nombre');

  if (!nombre) {
    return NextResponse.json(
      { error: 'Nombre requerido' },
      { status: 400 }
    );
  }

  console.log(`🔍 Buscando medicamento: ${nombre}`);

  try {
    // Estrategia 1: Buscar por nombre comercial en CIMA
    console.log('📍 Intentando búsqueda por nombre comercial en CIMA...');
    const controller1 = new AbortController();
    const timeoutId1 = setTimeout(() => controller1.abort(), 5000);

    try {
      let responseCIMA = await fetch(
        `https://cima.aemps.es/cima/rest/medicamentos?nombre=${encodeURIComponent(nombre)}`,
        {
          headers: { 'Accept': 'application/json' },
          signal: controller1.signal
        }
      );

      clearTimeout(timeoutId1);
      console.log(`CIMA (nombre): ${responseCIMA.status}`);

      if (responseCIMA.ok) {
        const dataCIMA = await responseCIMA.json();
        
        if (dataCIMA.resultados && dataCIMA.resultados.length > 0) {
          console.log(`✅ Encontrados ${dataCIMA.resultados.length} resultados en CIMA (nombre)`);
          return NextResponse.json({
            fuente: 'CIMA',
            resultados: dataCIMA.resultados.slice(0, 10)
          });
        }
      }
    } catch (err) {
      clearTimeout(timeoutId1);
      console.log('❌ Error en CIMA (nombre):', err);
    }

    // Estrategia 2: Buscar por principio activo en CIMA
    console.log('📍 Intentando búsqueda por principio activo en CIMA...');
    const controller2 = new AbortController();
    const timeoutId2 = setTimeout(() => controller2.abort(), 5000);

    try {
      let responseCIMA = await fetch(
        `https://cima.aemps.es/cima/rest/medicamentos?practiv1=${encodeURIComponent(nombre)}`,
        {
          headers: { 'Accept': 'application/json' },
          signal: controller2.signal
        }
      );

      clearTimeout(timeoutId2);
      console.log(`CIMA (principio activo): ${responseCIMA.status}`);

      if (responseCIMA.ok) {
        const dataCIMA = await responseCIMA.json();
        
        if (dataCIMA.resultados && dataCIMA.resultados.length > 0) {
          console.log(`✅ Encontrados ${dataCIMA.resultados.length} resultados en CIMA (principio activo)`);
          return NextResponse.json({
            fuente: 'CIMA',
            resultados: dataCIMA.resultados.slice(0, 10)
          });
        }
      }
    } catch (err) {
      clearTimeout(timeoutId2);
      console.log('❌ Error en CIMA (principio activo):', err);
    }

    // Estrategia 3: OpenFDA por nombre genérico
    console.log('📍 Intentando búsqueda en OpenFDA (generic_name)...');
    const controller3 = new AbortController();
    const timeoutId3 = setTimeout(() => controller3.abort(), 5000);

    try {
      const responseOpenFDA = await fetch(
        `https://api.fda.gov/drug/label.json?search=openfda.generic_name:"${encodeURIComponent(nombre)}"&limit=10`,
        { signal: controller3.signal }
      );

      clearTimeout(timeoutId3);
      console.log(`OpenFDA (generic_name): ${responseOpenFDA.status}`);

      if (responseOpenFDA.ok) {
        const dataOpenFDA = await responseOpenFDA.json();
        console.log(`📊 OpenFDA response:`, { 
          hasResults: !!dataOpenFDA.results,
          isArray: Array.isArray(dataOpenFDA.results),
          length: Array.isArray(dataOpenFDA.results) ? dataOpenFDA.results.length : 'N/A'
        });
        
        if (dataOpenFDA.results && Array.isArray(dataOpenFDA.results) && dataOpenFDA.results.length > 0) {
          console.log(`✅ Encontrados ${dataOpenFDA.results.length} resultados en OpenFDA (generic_name)`);
          return NextResponse.json({
            fuente: 'OpenFDA',
            resultados: dataOpenFDA.results.slice(0, 10)
          });
        }
      }
    } catch (err) {
      clearTimeout(timeoutId3);
      console.log('❌ Error en OpenFDA (generic_name):', err);
    }

    // Estrategia 4: OpenFDA por nombre comercial
    console.log('📍 Intentando búsqueda en OpenFDA (brand_name)...');
    const controller4 = new AbortController();
    const timeoutId4 = setTimeout(() => controller4.abort(), 5000);

    try {
      const responseOpenFDABrand = await fetch(
        `https://api.fda.gov/drug/label.json?search=openfda.brand_name:"${encodeURIComponent(nombre)}"&limit=10`,
        { signal: controller4.signal }
      );

      clearTimeout(timeoutId4);
      console.log(`OpenFDA (brand_name): ${responseOpenFDABrand.status}`);

      if (responseOpenFDABrand.ok) {
        const dataOpenFDABrand = await responseOpenFDABrand.json();
        console.log(`📊 OpenFDA brand_name response:`, { 
          hasResults: !!dataOpenFDABrand.results,
          isArray: Array.isArray(dataOpenFDABrand.results),
          length: Array.isArray(dataOpenFDABrand.results) ? dataOpenFDABrand.results.length : 'N/A'
        });
        
        if (dataOpenFDABrand.results && Array.isArray(dataOpenFDABrand.results) && dataOpenFDABrand.results.length > 0) {
          console.log(`✅ Encontrados ${dataOpenFDABrand.results.length} resultados en OpenFDA (brand_name)`);
          return NextResponse.json({
            fuente: 'OpenFDA',
            resultados: dataOpenFDABrand.results.slice(0, 10)
          });
        }
      }
    } catch (err) {
      clearTimeout(timeoutId4);
      console.log('❌ Error en OpenFDA (brand_name):', err);
    }

    // Estrategia 5: OpenFDA búsqueda general
    console.log('📍 Intentando búsqueda general en OpenFDA...');
    const controller5 = new AbortController();
    const timeoutId5 = setTimeout(() => controller5.abort(), 5000);

    try {
      const responseOpenFDAGeneral = await fetch(
        `https://api.fda.gov/drug/label.json?search=${encodeURIComponent(nombre)}&limit=10`,
        { signal: controller5.signal }
      );

      clearTimeout(timeoutId5);
      console.log(`OpenFDA (general): ${responseOpenFDAGeneral.status}`);

      if (responseOpenFDAGeneral.ok) {
        const dataOpenFDAGeneral = await responseOpenFDAGeneral.json();
        console.log(`📊 OpenFDA general response:`, { 
          hasResults: !!dataOpenFDAGeneral.results,
          isArray: Array.isArray(dataOpenFDAGeneral.results),
          length: Array.isArray(dataOpenFDAGeneral.results) ? dataOpenFDAGeneral.results.length : 'N/A'
        });
        
        if (dataOpenFDAGeneral.results && Array.isArray(dataOpenFDAGeneral.results) && dataOpenFDAGeneral.results.length > 0) {
          console.log(`✅ Encontrados ${dataOpenFDAGeneral.results.length} resultados en OpenFDA (general)`);
          return NextResponse.json({
            fuente: 'OpenFDA',
            resultados: dataOpenFDAGeneral.results.slice(0, 10)
          });
        }
      }
    } catch (err) {
      clearTimeout(timeoutId5);
      console.log('❌ Error en OpenFDA (general):', err);
    }

    console.log('❌ No se encontraron resultados en ninguna API');
    return NextResponse.json(
      {
        error: 'No se encontraron medicamentos con ese nombre',
        resultados: []
      },
      { status: 404 }
    );

  } catch (error) {
    console.error('❌ Error general en búsqueda:', error);
    return NextResponse.json(
      { error: 'Error al buscar medicamento', details: String(error) },
      { status: 500 }
    );
  }
}
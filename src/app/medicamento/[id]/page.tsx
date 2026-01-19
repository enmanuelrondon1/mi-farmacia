// src/app/medicamento/[id]/page.tsx
'use client';

import { useState, useEffect, use } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';

interface Medicamento {
  nombre: string;
  nregistro?: string;
  laboratorio?: string;
  principiosActivos?: string;
  indicaciones?: string;
  contraindicaciones?: string;
  dosificacion?: string;
  efectosSecundarios?: string;
  fuente: 'CIMA' | 'OpenFDA';
  cn?: string;
  fotos?: Array<{ url: string; tipo: string }>;
}

export default function DetalleMedicamento({ params }: { params: Promise<{ id: string }> }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const resolvedParams = use(params);
  const [medicamento, setMedicamento] = useState<Medicamento | null>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  const fuente = searchParams.get('fuente') as 'CIMA' | 'OpenFDA';
  const nombre = searchParams.get('nombre') || '';
  const setId = searchParams.get('setId'); // ✅ AGREGADO - Leer setId de query params

  useEffect(() => {
    cargarDetalles();
  }, [resolvedParams.id, fuente, setId]);

  const cargarDetalles = async () => {
    setCargando(true);
    setError('');

    try {
      console.log(`📌 Cargando detalles:`, { id: resolvedParams.id, fuente, setId });

      // Construir la URL con setId si está disponible
      let url = `/api/medicamentos/detalles?nregistro=${encodeURIComponent(resolvedParams.id)}&fuente=${fuente}`;
      
      if (setId) {
        url += `&setId=${encodeURIComponent(setId)}`;
        console.log(`✅ Agregando setId a la URL: ${setId}`);
      }

      console.log(`🔗 URL final:`, url);

      const response = await fetch(url);

      if (!response.ok) {
        throw new Error('Error al obtener detalles');
      }

      const data = await response.json();

      if (fuente === 'CIMA' && data.medicamento) {
        let indicaciones = 'Información no disponible en este momento';
        let contraindicaciones = 'Información no disponible en este momento';
        let dosificacion = 'Información no disponible en este momento';
        let efectosSecundarios = 'Información no disponible en este momento';
        
        if (data.fichaTecnicaHTML) {
          const html = data.fichaTecnicaHTML;
          const indicacionesExtracto = extraerSeccionHTML(html, '4.1');
          const contraindicacionesExtracto = extraerSeccionHTML(html, '4.3');
          const dosificacionExtracto = extraerSeccionHTML(html, '4.2');
          const efectosExtracto = extraerSeccionHTML(html, '4.8');
          
          if (indicacionesExtracto) indicaciones = indicacionesExtracto;
          if (contraindicacionesExtracto) contraindicaciones = contraindicacionesExtracto;
          if (dosificacionExtracto) dosificacion = dosificacionExtracto;
          if (efectosExtracto) efectosSecundarios = efectosExtracto;
        }
        
        setMedicamento({
          nombre: nombre || data.medicamento.nombre,
          nregistro: resolvedParams.id,
          laboratorio: data.medicamento.labtitular,
          principiosActivos: data.medicamento.pactivos,
          fotos: data.medicamento.fotos || [],
          fuente: 'CIMA',
          indicaciones,
          contraindicaciones,
          dosificacion,
          efectosSecundarios
        });
      } else if (fuente === 'OpenFDA' && data.medicamento) {
        const resultado = data.medicamento;
        
        const indicaciones = await traducirTexto(
          resultado.indications_and_usage?.[0] || 'No disponible'
        );
        const contraindicaciones = await traducirTexto(
          resultado.contraindications?.[0] || 'No disponible'
        );
        const dosificacion = await traducirTexto(
          resultado.dosage_and_administration?.[0] || 'No disponible'
        );
        const efectosSecundarios = await traducirTexto(
          resultado.adverse_reactions?.[0] || 'No disponible'
        );
        
        setMedicamento({
          nombre: nombre,
          laboratorio: resultado.openfda?.manufacturer_name?.[0] || 'No disponible',
          principiosActivos: resultado.openfda?.generic_name?.[0] || 'No disponible',
          fuente: 'OpenFDA',
          indicaciones,
          contraindicaciones,
          dosificacion,
          efectosSecundarios
        });
      }
    } catch (err) {
      console.error('❌ Error:', err);
      setError('Error al cargar los detalles del medicamento');
    } finally {
      setCargando(false);
    }
  };

const traducirTexto = async (texto: string): Promise<string> => {
  if (!texto || texto === 'No disponible') return texto;
  
  try {
    const response = await fetch('/api/traducir', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ 
        texto,
        idiomaDestino: 'es'  // Fijo a español, pero fácil de cambiar
      })
    });

    if (response.ok) {
      const data = await response.json();
      return data.traduccion;
    }
  } catch (err) {
    console.error('Error en traducción:', err);
  }
  
  return texto;  // Fallback
};


  const extraerSeccionHTML = (html: string, seccion: string): string | null => {
    try {
      const patrones = [
        new RegExp(`<span[^>]*>${seccion}[^<]*</span>\\s*([\\s\\S]{0,500})`, 'i'),
        new RegExp(`>${seccion}\\.[^<]*</[^>]+>\\s*<[^>]+>([^<]{50,500})`, 'i'),
        new RegExp(`${seccion}[^<]*</[^>]+>\\s*([\\s\\S]{50,500})`, 'i')
      ];
      
      for (const patron of patrones) {
        const match = html.match(patron);
        if (match && match[1]) {
          const texto = match[1]
            .replace(/<[^>]+>/g, ' ')
            .replace(/&nbsp;/g, ' ')
            .replace(/\s+/g, ' ')
            .trim();
          
          if (texto.length > 30) {
            return texto.substring(0, 400) + (texto.length > 400 ? '...' : '');
          }
        }
      }
    } catch (err) {
      console.error('Error extrayendo sección:', err);
    }
    
    return null;
  };

  if (cargando) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-indigo-600 mx-auto mb-4"></div>
          <p className="text-xl text-gray-700">Cargando información del medicamento...</p>
        </div>
      </div>
    );
  }

  if (error || !medicamento) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-4 sm:p-6 md:p-8">
        <div className="max-w-4xl mx-auto">
          <div className="bg-red-50 border-l-4 border-red-500 p-6 rounded-lg">
            <h2 className="text-xl font-bold text-red-900 mb-2">Error</h2>
            <p className="text-red-700">{error || 'No se pudo cargar la información'}</p>
            <button
              onClick={() => router.push('/')}
              className="mt-4 px-6 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
            >
              Volver al buscador
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-4 sm:p-6 md:p-8">
      <div className="max-w-6xl mx-auto">
        {/* Botón volver */}
        <button
          onClick={() => router.push('/')}
          className="mb-6 flex items-center gap-2 px-5 py-2 sm:px-6 sm:py-3 bg-white text-indigo-600 rounded-xl font-semibold hover:bg-indigo-50 transition-colors shadow-md"
        >
          <span className="text-xl">←</span> Volver al buscador
        </button>

        {/* Encabezado */}
        <div className="bg-white rounded-2xl shadow-2xl p-6 sm:p-8 mb-8">
          <div className="flex flex-col sm:flex-row justify-between items-start mb-4">
            <div className="flex-1 mb-4 sm:mb-0">
              <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold text-indigo-900 mb-3">
                {medicamento.nombre}
              </h1>
              <div className="flex flex-col sm:flex-row flex-wrap gap-x-4 gap-y-2 text-gray-600">
                <p>
                  <strong>Laboratorio:</strong> {medicamento.laboratorio}
                </p>
                <p>
                  <strong>Principios activos:</strong> {medicamento.principiosActivos}
                </p>
                {medicamento.nregistro && medicamento.fuente === 'CIMA' && (
                  <p>
                    <strong>Nº Registro:</strong> {medicamento.nregistro}
                  </p>
                )}
              </div>
            </div>
            <span className={`px-4 py-2 rounded-full text-sm font-semibold whitespace-nowrap self-start sm:self-center ${
              medicamento.fuente === 'CIMA' 
                ? 'bg-blue-100 text-blue-800' 
                : 'bg-purple-100 text-purple-800'
            }`}>
              {medicamento.fuente}
            </span>
          </div>

          {/* Imágenes */}
          {medicamento.fotos && medicamento.fotos.length > 0 && (
            <div className="mt-6 bg-gray-50 p-4 sm:p-6 rounded-xl">
              <h2 className="text-lg sm:text-xl font-bold text-gray-900 mb-4">📸 Imágenes del medicamento</h2>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {medicamento.fotos.map((foto, idx) => (
                  <div key={idx} className="relative aspect-square bg-white rounded-lg overflow-hidden shadow-md hover:shadow-xl transition-shadow">
                    <img
                      src={foto.url}
                      alt={`${medicamento.nombre} - ${foto.tipo}`}
                      className="w-full h-full object-contain p-3"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"><rect fill="%23f3f4f6"/><text x="50%" y="50%" text-anchor="middle" dy=".3em" fill="%239ca3af" font-size="12">Sin imagen</text></svg>';
                      }}
                    />
                    <div className="absolute bottom-0 left-0 right-0 bg-black bg-opacity-50 text-white text-xs p-2 text-center">
                      {foto.tipo === 'materialas' ? 'Envase' : 'Forma farmacéutica'}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Información detallada */}
        <div className="grid md:grid-cols-2 gap-6">
          <div className="bg-white rounded-xl shadow-lg p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 sm:w-12 sm:h-12 bg-blue-100 rounded-full flex items-center justify-center text-xl sm:text-2xl">
                📋
              </div>
              <h2 className="text-xl sm:text-2xl font-bold text-blue-900">Indicaciones</h2>
            </div>
            <p className="text-gray-700 leading-relaxed">
              {medicamento.indicaciones}
            </p>
          </div>

          <div className="bg-white rounded-xl shadow-lg p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 sm:w-12 sm:h-12 bg-red-100 rounded-full flex items-center justify-center text-xl sm:text-2xl">
                ⚠️
              </div>
              <h2 className="text-xl sm:text-2xl font-bold text-red-900">Contraindicaciones</h2>
            </div>
            <p className="text-gray-700 leading-relaxed">
              {medicamento.contraindicaciones}
            </p>
          </div>

          <div className="bg-white rounded-xl shadow-lg p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 sm:w-12 sm:h-12 bg-green-100 rounded-full flex items-center justify-center text-xl sm:text-2xl">
                💉
              </div>
              <h2 className="text-xl sm:text-2xl font-bold text-green-900">Dosificación</h2>
            </div>
            <p className="text-gray-700 leading-relaxed">
              {medicamento.dosificacion}
            </p>
          </div>

          <div className="bg-white rounded-xl shadow-lg p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 sm:w-12 sm:h-12 bg-yellow-100 rounded-full flex items-center justify-center text-xl sm:text-2xl">
                🔔
              </div>
              <h2 className="text-xl sm:text-2xl font-bold text-yellow-900">Efectos Secundarios</h2>
            </div>
            <p className="text-gray-700 leading-relaxed">
              {medicamento.efectosSecundarios}
            </p>
          </div>
        </div>

        {/* Aviso legal */}
        <div className="mt-8 bg-white rounded-xl shadow-lg p-6">
          <div className="flex items-start gap-4">
            <span className="text-3xl sm:text-4xl">⚕️</span>
            <div>
              <h3 className="text-base sm:text-lg font-bold text-gray-900 mb-2">Aviso importante</h3>
              <p className="text-gray-700">
                Esta información es solo de referencia y no sustituye el consejo médico profesional. 
                Siempre consulte con un profesional de la salud antes de tomar cualquier medicamento. 
                No use esta información para autodiagnosticarse o automedicarse.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
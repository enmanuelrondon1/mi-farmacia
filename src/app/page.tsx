//src/app/page.tsx
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

interface Medicamento {
  nombre: string;
  nregistro?: string;
  laboratorio?: string;
  principiosActivos?: string;
  fuente: "CIMA" | "OpenFDA";
  cn?: string;
  setId?: string;
}

export default function Home() {
  const router = useRouter();
  const [busqueda, setBusqueda] = useState("");
  const [medicamentos, setMedicamentos] = useState<Medicamento[]>([]);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState("");

  const buscarMedicamento = async () => {
    if (!busqueda.trim()) {
      setError("Por favor ingresa el nombre de un medicamento");
      return;
    }

    setCargando(true);
    setError("");
    setMedicamentos([]);

    try {
      const response = await fetch(
        `/api/medicamentos/buscar?nombre=${encodeURIComponent(busqueda)}`,
      );

      if (!response.ok) {
        throw new Error("Error en la búsqueda");
      }

      const data = await response.json();

      if (data.error) {
        setError(data.error);
        setCargando(false);
        return;
      }

      if (data.fuente === "CIMA" && data.resultados.length > 0) {
        const medicamentosCIMA = data.resultados.map((med: any) => ({
          nombre: med.nombre,
          nregistro: med.nregistro,
          laboratorio: med.labtitular,
          principiosActivos: med.pactivos || "No disponible",
          fuente: "CIMA" as const,
          cn: med.cn,
        }));

        setMedicamentos(medicamentosCIMA);
      } else if (data.fuente === "OpenFDA" && data.resultados.length > 0) {
        const medicamentosOpenFDA = data.resultados.map((med: any) => {
          console.log(`📌 Medicamento OpenFDA procesado:`, {
            nombre: med.openfda?.brand_name?.[0],
            setId: med.set_id,
            hasSetId: !!med.set_id
          });
          
          return {
            nombre: med.openfda?.brand_name?.[0] || "Sin nombre",
            nregistro: med.openfda?.brand_name?.[0] || "Sin nombre",
            laboratorio: med.openfda?.manufacturer_name?.[0] || "No disponible",
            principiosActivos: med.openfda?.generic_name?.[0] || "No disponible",
            fuente: "OpenFDA" as const,
            setId: med.set_id, // ✅ Guardar set_id directamente
          };
        });

        console.log(`✅ Medicamentos procesados:`, medicamentosOpenFDA);
        setMedicamentos(medicamentosOpenFDA);
      } else {
        setError("No se encontraron medicamentos con ese nombre");
      }
    } catch (err) {
      setError("Error al buscar el medicamento. Por favor intenta de nuevo.");
      console.error(err);
    } finally {
      setCargando(false);
    }
  };

  const verDetalles = (med: Medicamento) => {
    console.log(`🔗 Abriendo detalles:`, { 
      nombre: med.nombre, 
      fuente: med.fuente, 
      setId: med.setId,
      nregistro: med.nregistro
    });

    const params = new URLSearchParams({
      fuente: med.fuente,
      nombre: med.nombre,
    });
    
    // Si es OpenFDA y tenemos setId, usarlo
    if (med.fuente === "OpenFDA" && med.setId) {
      console.log(`✅ Usando setId para OpenFDA: ${med.setId}`);
      params.append("setId", med.setId);
      router.push(
        `/medicamento/${encodeURIComponent(med.setId)}?${params.toString()}`
      );
    } else if (med.fuente === "CIMA") {
      // Para CIMA, usar nregistro
      console.log(`✅ Usando nregistro para CIMA: ${med.nregistro}`);
      router.push(
        `/medicamento/${encodeURIComponent(med.nregistro || "")}?${params.toString()}`
      );
    } else {
      // Fallback si no tenemos setId
      console.warn(`⚠️ Sin setId/nregistro, usando nombre como fallback`);
      router.push(
        `/medicamento/${encodeURIComponent(med.nombre)}?${params.toString()}`
      );
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-4 sm:p-6 md:p-8">
      <div className="max-w-6xl mx-auto">
        <header className="text-center mb-12">
          <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold text-indigo-900 mb-3">
            💊 Buscador de Medicamentos
          </h1>
          <p className="text-base sm:text-lg text-gray-700">
            Información farmacéutica de España (CIMA) y Estados Unidos (OpenFDA)
          </p>
          <p className="text-sm text-gray-500 mt-2">
            Busca por nombre comercial o principio activo (ej: losartan,
            paracetamol, amlodipina)
          </p>
        </header>

        {/* Buscador */}
        <div className="bg-white rounded-2xl shadow-xl p-6 sm:p-8 mb-8">
          <div className="flex flex-col sm:flex-row gap-4">
            <input
              type="text"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              onKeyPress={(e) => e.key === "Enter" && buscarMedicamento()}
              placeholder="Ingresa el nombre del medicamento o principio activo..."
              className="flex-1 px-6 py-4 border-2 border-indigo-200 rounded-xl focus:outline-none focus:border-indigo-500 text-lg text-gray-900 placeholder:text-gray-400 w-full"
            />
            <button
              onClick={buscarMedicamento}
              disabled={cargando}
              className="px-8 py-4 bg-indigo-600 text-white rounded-xl font-semibold hover:bg-indigo-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors text-lg w-full sm:w-auto"
            >
              {cargando ? "Buscando..." : "Buscar"}
            </button>
          </div>

          {error && (
            <div className="mt-4 p-4 bg-red-100 border-l-4 border-red-500 text-red-700 rounded">
              {error}
            </div>
          )}
        </div>

        {/* Indicador de carga */}
        {cargando && (
          <div className="text-center py-12">
            <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-indigo-600 mx-auto mb-4"></div>
            <p className="text-xl text-gray-700">Buscando medicamentos...</p>
          </div>
        )}

        {/* Resultados */}
        {!cargando && medicamentos.length > 0 && (
          <div>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-2xl font-bold text-gray-900">
                {medicamentos.length} resultado
                {medicamentos.length !== 1 ? "s" : ""} encontrado
                {medicamentos.length !== 1 ? "s" : ""}
              </h2>
            </div>

            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {medicamentos.map((med, index) => (
                <div
                  key={index}
                  onClick={() => verDetalles(med)}
                  className="bg-white rounded-xl shadow-lg p-6 cursor-pointer hover:shadow-2xl transition-all border-2 border-transparent hover:border-indigo-300 hover:scale-105"
                >
                  <div className="flex justify-between items-start mb-3">
                    <h3 className="text-lg font-bold text-gray-900 flex-1 pr-2 line-clamp-2">
                      {med.nombre}
                    </h3>
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap ${
                        med.fuente === "CIMA"
                          ? "bg-blue-100 text-blue-800"
                          : "bg-purple-100 text-purple-800"
                      }`}
                    >
                      {med.fuente}
                    </span>
                  </div>

                  <div className="space-y-2 mb-4">
                    <p className="text-gray-600 text-sm">
                      <strong>Laboratorio:</strong>{" "}
                      {med.laboratorio || "No disponible"}
                    </p>
                    <p className="text-gray-600 text-sm line-clamp-2">
                      <strong>Principios activos:</strong>{" "}
                      {med.principiosActivos}
                    </p>
                    {med.nregistro && med.fuente === "CIMA" && (
                      <p className="text-gray-500 text-xs">
                        Nº Registro: {med.nregistro}
                      </p>
                    )}
                  </div>

                  <div className="mt-4 pt-4 border-t border-gray-200">
                    <div className="flex items-center justify-between text-indigo-600 font-semibold">
                      <span className="text-sm">Ver información completa</span>
                      <span className="text-xl">→</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Estado vacío */}
        {!cargando && medicamentos.length === 0 && !error && (
          <div className="text-center py-12 sm:py-16">
            <div className="text-5xl sm:text-6xl mb-4">🔍</div>
            <h3 className="text-xl sm:text-2xl font-bold text-gray-700 mb-2">
              Busca información de medicamentos
            </h3>
            <p className="text-gray-600">
              Ingresa el nombre de un medicamento o principio activo para
              comenzar
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
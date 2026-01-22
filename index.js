import React, { useState, useEffect, useRef } from 'react';
import { Camera, Download, Calendar, Clock, UserCheck, AlertCircle } from 'lucide-react';

const QRAttendanceSystem = () => {
  const [scanning, setScanning] = useState(false);
  const [records, setRecords] = useState([]);
  const [currentWeek, setCurrentWeek] = useState(1);
  const [lastScan, setLastScan] = useState(null);
  const videoRef = useRef(null);
  const streamRef = useRef(null);

  const ENTRY_TIME = { hour: 7, minute: 45 };

  useEffect(() => {
    const savedRecords = localStorage.getItem('attendanceRecords');
    if (savedRecords) {
      setRecords(JSON.parse(savedRecords));
    }
  }, []);

  const checkAttendanceStatus = (scanTime) => {
    const scanDate = new Date(scanTime);
    const entryLimit = new Date(scanDate);
    entryLimit.setHours(ENTRY_TIME.hour, ENTRY_TIME.minute, 0, 0);

    if (scanDate <= entryLimit) {
      return { status: 'TEMPRANO', color: 'text-green-600', bgColor: 'bg-green-100' };
    } else {
      return { status: 'TARDE', color: 'text-red-600', bgColor: 'bg-red-100' };
    }
  };

  const getWeekNumber = (date) => {
    const startOfYear = new Date(date.getFullYear(), 0, 1);
    const days = Math.floor((date - startOfYear) / (24 * 60 * 60 * 1000));
    return Math.ceil((days + startOfYear.getDay() + 1) / 7);
  };

  const startScanning = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: { facingMode: 'environment' } 
      });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        streamRef.current = stream;
      }
      setScanning(true);
    } catch (err) {
      alert('No se pudo acceder a la cámara. Por favor, permite el acceso.');
    }
  };

  const stopScanning = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
    }
    setScanning(false);
  };

  const handleManualEntry = () => {
    const teacherName = prompt('Ingrese el nombre completo del docente:');
    if (teacherName && teacherName.trim()) {
      processScan(teacherName.trim());
    }
  };

  const processScan = (teacherName) => {
    const now = new Date();
    const week = getWeekNumber(now);
    const status = checkAttendanceStatus(now);

    const newRecord = {
      id: Date.now(),
      name: teacherName,
      date: now.toISOString(),
      time: now.toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' }),
      week: week,
      status: status.status,
      color: status.color,
      bgColor: status.bgColor
    };

    const updatedRecords = [...records, newRecord];
    setRecords(updatedRecords);
    localStorage.setItem('attendanceRecords', JSON.stringify(updatedRecords));
    setLastScan(newRecord);

    setTimeout(() => setLastScan(null), 5000);
  };

  const exportToExcel = () => {
    const weeks = {};
    records.forEach(record => {
      if (!weeks[record.week]) {
        weeks[record.week] = [];
      }
      weeks[record.week].push(record);
    });

    let csvContent = '';
    
    Object.keys(weeks).sort((a, b) => a - b).forEach(week => {
      csvContent += `\n=== SEMANA ${week} ===\n`;
      csvContent += 'Nombre,Fecha,Hora,Estado\n';
      weeks[week].forEach(r => {
        const date = new Date(r.date).toLocaleDateString('es-PE');
        csvContent += `"${r.name}",${date},${r.time},${r.status}\n`;
      });
    });

    csvContent += '\n=== RESUMEN MENSUAL ===\n';
    csvContent += 'Nombre,Total Asistencias,Llegadas Tempranas,Llegadas Tardes\n';

    const summary = {};
    records.forEach(r => {
      if (!summary[r.name]) {
        summary[r.name] = { total: 0, temprano: 0, tarde: 0 };
      }
      summary[r.name].total++;
      if (r.status === 'TEMPRANO') summary[r.name].temprano++;
      if (r.status === 'TARDE') summary[r.name].tarde++;
    });

    Object.keys(summary).forEach(name => {
      const s = summary[name];
      csvContent += `"${name}",${s.total},${s.temprano},${s.tarde}\n`;
    });

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `asistencia_docentes_${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
  };

  const getMonthlyStats = () => {
    const stats = {};
    records.forEach(r => {
      if (!stats[r.name]) {
        stats[r.name] = { temprano: 0, tarde: 0, total: 0 };
      }
      stats[r.name].total++;
      if (r.status === 'TEMPRANO') stats[r.name].temprano++;
      if (r.status === 'TARDE') stats[r.name].tarde++;
    });
    return stats;
  };

  const weekRecords = records.filter(r => r.week === currentWeek);
  const monthlyStats = getMonthlyStats();

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-4">
      <div className="max-w-6xl mx-auto">
        <div className="bg-white rounded-xl shadow-lg p-6 mb-6">
          <h1 className="text-3xl font-bold text-indigo-900 mb-2 flex items-center gap-3">
            <UserCheck className="w-8 h-8" />
            Sistema de Asistencia Docente
          </h1>
          <p className="text-gray-600">Hora de entrada: 7:45 AM</p>
        </div>

        {lastScan && (
          <div className={`${lastScan.bgColor} border-2 border-current rounded-xl p-6 mb-6 animate-pulse`}>
            <div className="flex items-center gap-3">
              <AlertCircle className={`w-8 h-8 ${lastScan.color}`} />
              <div>
                <p className={`text-2xl font-bold ${lastScan.color}`}>
                  ¡{lastScan.status}!
                </p>
                <p className="text-lg font-semibold">{lastScan.name}</p>
                <p className="text-gray-600">Hora: {lastScan.time}</p>
              </div>
            </div>
          </div>
        )}

        <div className="grid md:grid-cols-2 gap-6 mb-6">
          <div className="bg-white rounded-xl shadow-lg p-6">
            <h2 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
              <Camera className="w-6 h-6" />
              Escanear QR
            </h2>
            
            {!scanning ? (
              <div className="space-y-3">
                <button
                  onClick={startScanning}
                  className="w-full bg-indigo-600 text-white py-3 px-6 rounded-lg font-semibold hover:bg-indigo-700 transition"
                >
                  Iniciar Escáner
                </button>
                <button
                  onClick={handleManualEntry}
                  className="w-full bg-gray-600 text-white py-3 px-6 rounded-lg font-semibold hover:bg-gray-700 transition"
                >
                  Entrada Manual
                </button>
              </div>
            ) : (
              <div>
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  className="w-full rounded-lg mb-3"
                />
                <button
                  onClick={stopScanning}
                  className="w-full bg-red-600 text-white py-3 px-6 rounded-lg font-semibold hover:bg-red-700 transition"
                >
                  Detener Escáner
                </button>
                <p className="text-sm text-gray-600 mt-2">
                  Nota: Para demostración, use "Entrada Manual"
                </p>
              </div>
            )}
          </div>

          <div className="bg-white rounded-xl shadow-lg p-6">
            <h2 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
              <Clock className="w-6 h-6" />
              Resumen de Hoy
            </h2>
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-green-100 p-4 rounded-lg">
                <p className="text-green-800 font-semibold">Tempranos</p>
                <p className="text-3xl font-bold text-green-600">
                  {records.filter(r => {
                    const today = new Date().toDateString();
                    const rDate = new Date(r.date).toDateString();
                    return rDate === today && r.status === 'TEMPRANO';
                  }).length}
                </p>
              </div>
              <div className="bg-red-100 p-4 rounded-lg">
                <p className="text-red-800 font-semibold">Tardes</p>
                <p className="text-3xl font-bold text-red-600">
                  {records.filter(r => {
                    const today = new Date().toDateString();
                    const rDate = new Date(r.date).toDateString();
                    return rDate === today && r.status === 'TARDE';
                  }).length}
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-lg p-6 mb-6">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-bold text-gray-800 flex items-center gap-2">
              <Calendar className="w-6 h-6" />
              Semana {currentWeek}
            </h2>
            <div className="flex gap-2">
              <button
                onClick={() => setCurrentWeek(Math.max(1, currentWeek - 1))}
                className="px-4 py-2 bg-gray-200 rounded-lg hover:bg-gray-300"
              >
                ← Anterior
              </button>
              <button
                onClick={() => setCurrentWeek(currentWeek + 1)}
                className="px-4 py-2 bg-gray-200 rounded-lg hover:bg-gray-300"
              >
                Siguiente →
              </button>
            </div>
          </div>
          
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-gray-100">
                  <th className="px-4 py-2 text-left">Nombre</th>
                  <th className="px-4 py-2 text-left">Fecha</th>
                  <th className="px-4 py-2 text-left">Hora</th>
                  <th className="px-4 py-2 text-left">Estado</th>
                </tr>
              </thead>
              <tbody>
                {weekRecords.length === 0 ? (
                  <tr>
                    <td colSpan="4" className="text-center py-8 text-gray-500">
                      No hay registros para esta semana
                    </td>
                  </tr>
                ) : (
                  weekRecords.map(record => (
                    <tr key={record.id} className="border-b hover:bg-gray-50">
                      <td className="px-4 py-3 font-semibold">{record.name}</td>
                      <td className="px-4 py-3">
                        {new Date(record.date).toLocaleDateString('es-PE')}
                      </td>
                      <td className="px-4 py-3">{record.time}</td>
                      <td className="px-4 py-3">
                        <span className={`px-3 py-1 rounded-full text-sm font-semibold ${record.bgColor} ${record.color}`}>
                          {record.status}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-lg p-6 mb-6">
          <h2 className="text-xl font-bold text-gray-800 mb-4">Resumen Mensual</h2>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-gray-100">
                  <th className="px-4 py-2 text-left">Docente</th>
                  <th className="px-4 py-2 text-center">Total</th>
                  <th className="px-4 py-2 text-center">Tempranos</th>
                  <th className="px-4 py-2 text-center">Tardes</th>
                </tr>
              </thead>
              <tbody>
                {Object.keys(monthlyStats).length === 0 ? (
                  <tr>
                    <td colSpan="4" className="text-center py-8 text-gray-500">
                      No hay registros aún
                    </td>
                  </tr>
                ) : (
                  Object.keys(monthlyStats).map(name => (
                    <tr key={name} className="border-b hover:bg-gray-50">
                      <td className="px-4 py-3 font-semibold">{name}</td>
                      <td className="px-4 py-3 text-center">{monthlyStats[name].total}</td>
                      <td className="px-4 py-3 text-center text-green-600 font-semibold">
                        {monthlyStats[name].temprano}
                      </td>
                      <td className="px-4 py-3 text-center text-red-600 font-semibold">
                        {monthlyStats[name].tarde}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        <button
          onClick={exportToExcel}
          className="w-full bg-green-600 text-white py-4 px-6 rounded-xl font-semibold hover:bg-green-700 transition flex items-center justify-center gap-2 text-lg shadow-lg"
        >
          <Download className="w-6 h-6" />
          Exportar a Excel (CSV)
        </button>
      </div>
    </div>
  );
};

export default QRAttendanceSystem;
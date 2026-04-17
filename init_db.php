<?php
/**
 * Script de inicialización de la base de datos SQLite
 * Debe ejecutarse UNA SOLA VEZ desde la línea de comandos o navegador.
 * Desde terminal: php init_db.php
 * Desde navegador: http://localhost/acelerador_web/init_db.php
 */

// Configuración
$carpetaExcel = __DIR__ . '/_resultados';
$archivoDB    = __DIR__ . '/acelerador.db';

// Eliminar base de datos anterior si existe (opcional, para empezar limpio)
if (file_exists($archivoDB)) {
    unlink($archivoDB);
}

// Crear o abrir base de datos SQLite
$db = new SQLite3($archivoDB);
$db->enableExceptions(true);

// 1. Tabla principal de artículos
$db->exec("
    CREATE TABLE articulos (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        tema TEXT,
        titulo TEXT,
        capitulo TEXT,
        segmento TEXT,
        clave TEXT,
        articulo TEXT,
        contenido TEXT
    )
");

// 2. Tabla virtual FTS5 para búsqueda de texto completo
$db->exec("
    CREATE VIRTUAL TABLE articulos_fts USING fts5(
        tema, titulo, capitulo, segmento, clave, articulo, contenido,
        content=articulos,
        content_rowid=id
    )
");

// 3. Función para insertar datos desde un archivo Excel (usando PhpSpreadsheet si está instalado, 
//    pero para simplificar, podemos usar la extensión COM de Windows si está disponible, 
//    o mejor aún, leer los archivos CSV que podemos generar fácilmente desde PowerShell).
// 
//    Para evitar dependencias externas en PHP, vamos a convertir los Excel a CSV primero.
//    Dado que ya estamos en PowerShell, hagamos esa conversión rápida.

echo "Procesando archivos Excel...\n";

// Buscar todos los archivos .xlsx en _resultados
$archivos = glob($carpetaExcel . '/*.xlsx');
$totalInsertados = 0;

foreach ($archivos as $rutaExcel) {
    $nombreBase = basename($rutaExcel, '.xlsx');
    echo "Procesando $nombreBase... ";
    
    // Convertir a CSV usando PowerShell (se ejecuta una sola vez)
    $csvTemp = $carpetaExcel . '/' . $nombreBase . '.csv';
    $comando = "powershell -Command \"Import-Excel -Path '$rutaExcel' | Export-Csv -Path '$csvTemp' -NoTypeInformation -Encoding UTF8\"";
    exec($comando);
    
    if (!file_exists($csvTemp)) {
        echo "Error al convertir a CSV.\n";
        continue;
    }
    
    // Leer CSV e insertar
    $fila = 0;
    $insertados = 0;
    if (($handle = fopen($csvTemp, "r")) !== FALSE) {
        // Preparar sentencias
        $stmtArticulo = $db->prepare("
            INSERT INTO articulos 
            (tema, titulo, capitulo, segmento, clave, articulo, contenido)
            VALUES (:tema, :titulo, :capitulo, :segmento, :clave, :articulo, :contenido)
        ");
        
        while (($datos = fgetcsv($handle, 0, ",")) !== FALSE) {
            $fila++;
            if ($fila == 1) continue; // Saltar cabecera
            
            // Mapear columnas (asumiendo orden: TEMA, TITULO, CAPITULO, SEGMENTO, CLAVE, ARTICULO, CONTENIDO)
            if (count($datos) < 7) continue;
            
            $stmtArticulo->bindValue(':tema', $datos[0], SQLITE3_TEXT);
            $stmtArticulo->bindValue(':titulo', $datos[1], SQLITE3_TEXT);
            $stmtArticulo->bindValue(':capitulo', $datos[2], SQLITE3_TEXT);
            $stmtArticulo->bindValue(':segmento', $datos[3], SQLITE3_TEXT);
            $stmtArticulo->bindValue(':clave', $datos[4], SQLITE3_TEXT);
            $stmtArticulo->bindValue(':articulo', $datos[5], SQLITE3_TEXT);
            $stmtArticulo->bindValue(':contenido', $datos[6], SQLITE3_TEXT);
            
            $stmtArticulo->execute();
            $insertados++;
        }
        fclose($handle);
        
        // Eliminar CSV temporal
        unlink($csvTemp);
    }
    
    echo "$insertados artículos insertados.\n";
    $totalInsertados += $insertados;
}

// Reconstruir índice FTS
$db->exec("INSERT INTO articulos_fts(articulos_fts) VALUES('rebuild')");

echo "\nTotal de registros insertados: $totalInsertados\n";
echo "Base de datos creada en: $archivoDB\n";

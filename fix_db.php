<?php
$db = new SQLite3('acelerador.db');
$result = $db->query("PRAGMA table_info(articulos)");
$columnas = [];
while ($row = $result->fetchArray(SQLITE3_ASSOC)) {
    $columnas[] = $row['name'];
}
if (in_array('articolo', $columnas)) {
    $db->exec('ALTER TABLE articulos RENAME COLUMN articolo TO articulo');
    echo "Columna renombrada.\n";
}
$db->exec('DELETE FROM articulos_fts;');
$db->exec('INSERT INTO articulos_fts(articulos_fts) VALUES(\'rebuild\');');
echo "Índice reconstruido.\n";
$count = $db->querySingle('SELECT COUNT(*) FROM articulos_fts');
echo "Registros FTS: $count\n";
$q = $db->query('SELECT rowid FROM articulos_fts WHERE articulos_fts MATCH \'consejo*\' LIMIT 1');
if ($row = $q->fetchArray()) {
    echo "Búsqueda OK. Rowid: " . $row[0] . "\n";
} else {
    echo "Búsqueda sin resultados.\n";
}
?>

<?php
header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');

try {
    $db = new SQLite3('acelerador.db');
    $db->enableExceptions(true);
} catch (Exception $e) {
    echo json_encode(['error' => 'No se pudo abrir la base de datos: ' . $e->getMessage()]);
    exit;
}

// Endpoint de búsqueda
if (isset($_GET['buscar'])) {
    $termino = SQLite3::escapeString($_GET['buscar']);
    
    // Consulta FTS5 con JOIN para obtener todos los campos
    $query = "
        SELECT a.id, a.tema, a.titulo, a.capitulo, a.articulo, a.contenido,
               snippet(articulos_fts, 0, '<mark>', '</mark>', '...', 30) as resumen
        FROM articulos_fts 
        JOIN articulos a ON articulos_fts.rowid = a.id
        WHERE articulos_fts MATCH '$termino*'
        ORDER BY rank
        LIMIT 50
    ";
    
    $result = $db->query($query);
    $articulos = [];
    while ($row = $result->fetchArray(SQLITE3_ASSOC)) {
        $articulos[] = $row;
    }
    echo json_encode(['resultados' => $articulos]);
    exit;
}

// Endpoint para obtener artículo completo por ID
if (isset($_GET['id'])) {
    $id = (int)$_GET['id'];
    $stmt = $db->prepare("SELECT * FROM articulos WHERE id = :id");
    $stmt->bindValue(':id', $id, SQLITE3_INTEGER);
    $result = $stmt->execute();
    $articulo = $result->fetchArray(SQLITE3_ASSOC);
    echo json_encode($articulo);
    exit;
}

// Endpoint para relaciones entre artículos
if (isset($_GET['relacionar'])) {
    $ids = explode(',', $_GET['relacionar']);
    $ids = array_map('intval', $ids);
    $placeholders = implode(',', array_fill(0, count($ids), '?'));
    $stmt = $db->prepare("SELECT id, tema, titulo, clave, contenido FROM articulos WHERE id IN ($placeholders)");
    foreach ($ids as $i => $id) {
        $stmt->bindValue($i+1, $id, SQLITE3_INTEGER);
    }
    $result = $stmt->execute();
    $articulos = [];
    while ($row = $result->fetchArray(SQLITE3_ASSOC)) {
        $articulos[] = $row;
    }
    echo json_encode($articulos);
    exit;
}

echo json_encode(['error' => 'Parámetro no válido']);
?>
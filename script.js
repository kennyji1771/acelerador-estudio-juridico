// Estado de la aplicación
const state = {
    resultados: [],
    seleccionados: new Map(),
};

document.addEventListener('DOMContentLoaded', () => {
    // Elementos del DOM
    const busquedaInput = document.getElementById('busquedaInput');
    const buscarBtn = document.getElementById('buscarBtn');
    const resultsContainer = document.getElementById('resultsContainer');
    const resultCount = document.getElementById('resultCount');
    const statusMessage = document.getElementById('statusMessage');
    const selectionPanel = document.getElementById('selectionPanel');
    const selectionCount = document.getElementById('selectionCount');
    const selectedItemsList = document.getElementById('selectedItemsList');
    const clearSelectionBtn = document.getElementById('clearSelectionBtn');
    const analyzeRelationsBtn = document.getElementById('analyzeRelationsBtn');
    const exportTxtBtn = document.getElementById('exportTxtBtn');

    const articleModal = document.getElementById('articleModal');
    const treeModal = document.getElementById('treeModal');
    const modalContent = document.getElementById('modalContent');
    const treeContainer = document.getElementById('treeContainer');
    const closeButtons = document.querySelectorAll('.close');

    // Event Listeners
    buscarBtn.addEventListener('click', realizarBusqueda);
    busquedaInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') realizarBusqueda();
    });
    clearSelectionBtn.addEventListener('click', limpiarSeleccion);
    analyzeRelationsBtn.addEventListener('click', mostrarArbolRelaciones);
    exportTxtBtn.addEventListener('click', exportarTxt);
    closeButtons.forEach(btn => btn.addEventListener('click', cerrarModales));
    window.addEventListener('click', (e) => {
        if (e.target === articleModal || e.target === treeModal) cerrarModales();
    });

    // Funciones
    async function realizarBusqueda() {
        const termino = busquedaInput.value.trim();
        if (!termino) {
            statusMessage.textContent = 'Por favor, ingrese un término de búsqueda.';
            statusMessage.className = 'status-message error';
            return;
        }

        statusMessage.textContent = 'Buscando...';
        statusMessage.className = 'status-message info';
        resultsContainer.innerHTML = '';

        try {
            const response = await fetch(`/acelerador_web/api.php?buscar=${encodeURIComponent(termino)}`);
            const data = await response.json();
            
            if (data.resultados && data.resultados.length > 0) {
                state.resultados = data.resultados;
                mostrarResultados(data.resultados);
                resultCount.textContent = `${data.resultados.length} resultados`;
                statusMessage.textContent = '';
            } else {
                resultCount.textContent = '';
                statusMessage.textContent = 'No se encontraron artículos.';
                statusMessage.className = 'status-message info';
            }
        } catch (error) {
            console.error(error);
            statusMessage.textContent = 'Error al realizar la búsqueda.';
            statusMessage.className = 'status-message error';
        }
    }

    function mostrarResultados(resultados) {
        const agrupados = resultados.reduce((acc, art) => {
            if (!acc[art.tema]) acc[art.tema] = [];
            acc[art.tema].push(art);
            return acc;
        }, {});

        resultsContainer.innerHTML = '';
        for (const [tema, articulos] of Object.entries(agrupados)) {
            const grupoDiv = document.createElement('div');
            grupoDiv.className = 'tema-group';
            grupoDiv.innerHTML = `<div class="tema-title">${tema}</div>`;

            articulos.forEach(art => {
                const card = crearCardArticulo(art);
                grupoDiv.appendChild(card);
            });

            resultsContainer.appendChild(grupoDiv);
        }
    }

    function crearCardArticulo(art) {
        const div = document.createElement('div');
        div.className = 'article-card';
        div.dataset.id = art.id;
        
        const tituloMostrar = art.titulo ? art.titulo : (art.articulo || '');
        
        div.innerHTML = `
            <div class="article-header">
                <span class="article-title">${tituloMostrar}</span>
                <span class="article-ref">${art.articulo || ''}</span>
            </div>
            <div class="article-resumen">${art.resumen || art.contenido.substring(0, 200) + '...'}</div>
            <div style="margin-top: 8px; display: flex; gap: 8px;">
                <button class="ver-completo" data-id="${art.id}">📄 Ver completo</button>
                <button class="seleccionar-btn" data-id="${art.id}">➕ Seleccionar</button>
            </div>
        `;

        div.querySelector('.ver-completo').addEventListener('click', (e) => {
            e.stopPropagation();
            verArticuloCompleto(art.id);
        });

        div.querySelector('.seleccionar-btn').addEventListener('click', (e) => {
            e.stopPropagation();
            agregarASeleccion(art);
        });

        return div;
    }

    async function verArticuloCompleto(id) {
        try {
            const response = await fetch(`/acelerador_web/api.php?id=${id}`);
            const art = await response.json();
            modalContent.innerHTML = `
                <h2>${art.titulo || 'Artículo'}</h2>
                <p><strong>Tema:</strong> ${art.tema}</p>
                <p><strong>Capítulo:</strong> ${art.capitulo || 'N/A'}</p>
                <p><strong>${art.articulo}</strong></p>
                <div style="background:#f1f5f9; padding:16px; border-radius:8px; margin-top:12px;">
                    ${art.contenido}
                </div>
            `;
            articleModal.style.display = 'block';
        } catch (error) {
            alert('Error al cargar el artículo');
        }
    }

    function agregarASeleccion(art) {
        if (!state.seleccionados.has(art.id)) {
            state.seleccionados.set(art.id, art);
            actualizarPanelSeleccion();
        }
    }

    function quitarDeSeleccion(id) {
        state.seleccionados.delete(id);
        actualizarPanelSeleccion();
    }

    function actualizarPanelSeleccion() {
        const count = state.seleccionados.size;
        selectionCount.textContent = count;
        
        if (count > 0) {
            selectionPanel.style.display = 'block';
            clearSelectionBtn.style.display = 'inline-block';
            
            selectedItemsList.innerHTML = '';
            for (const art of state.seleccionados.values()) {
                const item = document.createElement('div');
                item.className = 'selected-item';
                item.innerHTML = `
                    <span>${art.titulo || art.articulo} (${art.tema.substring(0,30)}...)</span>
                    <button class="remove-btn" data-id="${art.id}">✖</button>
                `;
                item.querySelector('.remove-btn').addEventListener('click', () => quitarDeSeleccion(art.id));
                selectedItemsList.appendChild(item);
            }
        } else {
            selectionPanel.style.display = 'none';
            clearSelectionBtn.style.display = 'none';
        }
    }

    function limpiarSeleccion() {
        state.seleccionados.clear();
        actualizarPanelSeleccion();
    }

    function cerrarModales() {
        articleModal.style.display = 'none';
        treeModal.style.display = 'none';
    }

    function construirArbolRelaciones(articulos) {
        const arbol = {
            nombre: 'Artículos seleccionados',
            hijos: []
        };

        const porTema = {};
        articulos.forEach(art => {
            if (!porTema[art.tema]) porTema[art.tema] = [];
            porTema[art.tema].push(art);
        });

        for (const [tema, arts] of Object.entries(porTema)) {
            const nodoTema = {
                nombre: tema,
                hijos: arts.map(art => ({
                    nombre: `${art.articulo || ''} ${art.titulo || ''}`.trim(),
                    valor: art
                }))
            };
            arbol.hijos.push(nodoTema);
        }

        return arbol;
    }

    function formatearArbol(arbol, prefijo = '', esUltimo = true) {
        let resultado = '';
        const simboloRama = esUltimo ? '└── ' : '├── ';
        const simboloContinua = esUltimo ? '    ' : '│   ';
        
        resultado += prefijo + simboloRama + arbol.nombre + '\n';
        
        if (arbol.hijos) {
            const hijos = arbol.hijos;
            for (let i = 0; i < hijos.length; i++) {
                const hijo = hijos[i];
                const esUltimoHijo = (i === hijos.length - 1);
                resultado += formatearArbol(hijo, prefijo + simboloContinua, esUltimoHijo);
            }
        }
        return resultado;
    }

    async function mostrarArbolRelaciones() {
        if (state.seleccionados.size === 0) {
            alert('Seleccione al menos un artículo.');
            return;
        }
        
        const ids = Array.from(state.seleccionados.keys()).join(',');
        try {
            const response = await fetch(`/acelerador_web/api.php?relacionar=${ids}`);
            const articulos = await response.json();
            
            const arbol = construirArbolRelaciones(articulos);
            const textoArbol = formatearArbol(arbol);
            treeContainer.textContent = textoArbol;
            treeModal.style.display = 'block';
        } catch (error) {
            alert('Error al generar relaciones');
        }
    }

    function exportarTxt() {
        if (state.seleccionados.size === 0) {
            alert('No hay artículos seleccionados.');
            return;
        }
        
        const ids = Array.from(state.seleccionados.keys()).join(',');
        fetch(`/acelerador_web/api.php?relacionar=${ids}`)
            .then(r => r.json())
            .then(articulos => {
                const arbol = construirArbolRelaciones(articulos);
                const textoArbol = formatearArbol(arbol);
                
                const blob = new Blob([textoArbol], {type: 'text/plain;charset=utf-8'});
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = 'arbol_juridico.txt';
                a.click();
                URL.revokeObjectURL(url);
            })
            .catch(err => alert('Error al exportar'));
    }

    const copyTreeBtn = document.getElementById('copyTreeBtn');
    if (copyTreeBtn) {
        copyTreeBtn.addEventListener('click', () => {
            const texto = treeContainer.textContent;
            navigator.clipboard.writeText(texto).then(() => {
                alert('Árbol copiado al portapapeles');
            }).catch(() => alert('Error al copiar'));
        });
    }
});
// Las figuras (components/decorator) traen los nombres de sus opciones en inglés: aquí se traducen para el panel. Lo que no esté en
// la lista se muestra tal cual, así una figura nueva funciona sin tocar este archivo.
const ES: Record<string, string> = {
    // Figuras
    'Ornament ball': 'Bola', 'Star': 'Estrella', 'Christmas tree': 'Árbol', 'Bow': 'Moño', 'Holly': 'Acebo', 'Candy cane': 'Bastón',
    'Icicles': 'Carámbanos', 'Garland': 'Guirnalda',
    // Grupos
    'Ball': 'Bola', 'Pattern': 'Patrón', 'Hanger': 'Colgante', 'Motion': 'Movimiento', 'Colors': 'Colores', 'Light': 'Luz', 'Tree': 'Árbol',
    'Lights': 'Luces', 'Ornaments': 'Adornos', 'Topper': 'Punta', 'Base': 'Base', 'Edge': 'Borde', 'Leaves': 'Hojas', 'Berries': 'Bayas',
    'Ribbon': 'Cinta', 'Shape': 'Forma', 'Stripes': 'Rayas', 'Look': 'Acabado', 'Glass': 'Vidrio', 'Even layout': 'Adornos repartidos',
    'Default colors': 'Colores de los adornos',
    // Opciones
    'Finish': 'Acabado', 'Color': 'Color', 'Shine': 'Brillo', 'Pattern color': 'Color del patrón', 'String': 'Hilo', 'String color': 'Color del hilo',
    'String length': 'Largo del hilo', 'Cap color': 'Color de la tapa', 'Swing': 'Balanceo', 'Style': 'Estilo', 'Points': 'Puntas', 'Fatness': 'Grosor',
    'Rounded tips': 'Puntas redondeadas', 'Spin': 'Giro', 'Glow color': 'Color del resplandor', 'Glow': 'Resplandor', 'Light rays': 'Rayos de luz',
    'Twinkle': 'Parpadeo', 'Hang on a thread': 'Colgar de un hilo', 'Tiers': 'Pisos', 'Height': 'Alto', 'Foliage': 'Follaje', 'Snow': 'Nieve',
    'Garland color': 'Color de la guirnalda', 'Light colors': 'Colores de las luces', 'Ornament size': 'Tamaño de los adornos',
    'Ornament colors': 'Colores de los adornos', 'Topper color': 'Color de la punta', 'Pot color': 'Color de la maceta', 'Trunk color': 'Color del tronco',
    'Shuffle ornaments': 'Mezclar adornos', 'Ribbon color': 'Color de la cinta', 'Loop size': 'Tamaño de los lazos', 'Ribbon width': 'Ancho de la cinta',
    'Tail length': 'Largo de las puntas', 'Satin sheen': 'Brillo satinado', 'Gold wire edge': 'Filo de alambre', 'Wire color': 'Color del alambre',
    'Sway': 'Vaivén', 'Fan': 'Abanico', 'Length': 'Largo', 'Width': 'Ancho', 'Curl': 'Curvatura', 'Leaf color': 'Color de la hoja', 'Shadow side': 'Lado en sombra',
    'Frost': 'Escarcha', 'Berry size': 'Tamaño de las bayas', 'Berry color': 'Color de las bayas', 'Shuffle': 'Mezclar', 'Thickness': 'Grosor',
    'Hook radius': 'Radio del gancho', 'Hook tail': 'Punta del gancho', 'Stripe colors': 'Colores de las rayas', 'Stripe length': 'Largo de las rayas',
    'Slant': 'Inclinación', 'Glint': 'Destello', 'Count': 'Cantidad', 'Length (% of edge)': 'Largo (% del ancho)', 'Uneven': 'Irregularidad',
    'Ice color': 'Color del hielo', 'Frosted lip': 'Borde escarchado', 'Glints': 'Destellos', 'Drips': 'Goteo', 'Bulb colors': 'Colores de los bombillos',
    'Swags': 'Ondas', 'Sag (% of edge)': 'Caída (% del ancho)', 'Fullness': 'Frondosidad', 'Tips': 'Puntas', 'Pinecones': 'Piñas',
    'Bows at the swags': 'Moños en las ondas', 'String of lights': 'Tira de luces', 'Light count': 'Cantidad de luces', 'Bow color': 'Color de los moños',
    'Twinkle lights': 'Luces que parpadean', 'Needle shuffle': 'Mezclar agujas',
    // Valores
    'Round': 'Redonda', 'Oval': 'Ovalada', 'Drop': 'Gota', 'Glossy': 'Brillante', 'Matte': 'Mate', 'Mercury': 'Espejo', 'Glitter': 'Escarchada', 'None': 'Ninguno',
    'Bands': 'Bandas', 'Dots': 'Puntos', 'Zigzag': 'Zigzag', 'Flakes': 'Copos', 'Stars': 'Estrellas', 'Segments': 'Gajos', 'Chevrons': 'Galones',
    'Thread': 'Hilo', 'Chain': 'Cadena', 'Faceted': 'Facetada', 'Soft': 'Suave', 'Flat': 'Plana', 'Outline': 'Contorno', 'Layered': 'En capas', 'Pine': 'Pino',
    'Beads': 'Perlas', 'Tinsel': 'Espumillón', 'Pot': 'Maceta', 'Presents': 'Regalos', 'Trunk': 'Tronco', 'Classic': 'Clásico', 'Double': 'Doble', 'Full': 'Completo',
    'Plaid': 'Escocés', 'Center line': 'Línea central', 'Light strands': 'Tiras de luces', 'Fir': 'Abeto', 'Long pine': 'Pino largo',
    // Estilos listos (presets)
    'Classic red': 'Rojo clásico', 'Gold mercury': 'Espejo dorado', 'Midnight flakes': 'Copos de medianoche', 'Candy stripe': 'Rayas de caramelo',
    'Emerald glitter': 'Esmeralda escarchada', 'Rose matte dots': 'Rosa con puntos', 'Pearl drop': 'Gota de perla', 'Snowman zigzag': 'Zigzag de nieve',
    'Double red wire': 'Doble rojo con filo', 'Full velvet': 'Terciopelo', 'Forest plaid': 'Escocés verde', 'Gold satin': 'Satín dorado', 'Navy dots': 'Azul con puntos',
    'Green & red': 'Verde y rojo', 'Mint': 'Menta', 'Fat & short': 'Corto y grueso', 'Blue ice': 'Hielo azul', 'Skinny': 'Delgado', 'Gold & red': 'Oro y rojo', 'Snowy': 'Nevada',
    'One big swag': 'Una sola onda', 'Ribboned': 'Con cinta', 'Frosted': 'Escarchado', 'Winterberry': 'Bayas de invierno', 'Pair': 'Pareja', 'Wreath sprig': 'Ramita',
    'Heavy frost': 'Mucha escarcha', 'Fine & dense': 'Finos y juntos', 'Warm lights': 'Luces cálidas', 'Colorful lights': 'Luces de colores', 'Golden': 'Dorada',
    'Silver': 'Plateada', 'Ice blue': 'Azul hielo', 'Spiky nova': 'Nova', 'Chubby': 'Rellenita', 'Neon outline': 'Neón', 'Hanging': 'Colgante', 'Snowy pine': 'Pino nevado',
    'Red & gold': 'Rojo y oro', 'Candy round': 'Dulce redondo', 'Frosted blue': 'Azul escarchado', 'Mini': 'Mini',
};

export const es = (label: string) => ES[label] ?? label;

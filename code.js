"use strict";
// This is the main plugin code that runs in the Figma environment
// It extracts metadata from selected pages/frames
figma.showUI(__html__, { width: 400, height: 600 });
// Listen for messages from the UI
figma.ui.onmessage = async (msg) => {
    let metadata = null;
    if (msg.type === 'extract-metadata') {
        metadata = await extractMetadata();
    }
    const response = await fetch("http://localhost:3001/mcp/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(metadata)
    });
    const result = await response.json();
    figma.ui.postMessage({
        type: 'metadata-extracted',
        data: result
    });
    if (msg.type === 'close') {
        figma.closePlugin();
    }
};
async function extractMetadata() {
    const selection = figma.currentPage.selection;
    if (selection.length === 0) {
        // If nothing selected, extract current page metadata
        return extractPageMetadata(figma.currentPage);
    }
    else {
        // Extract metadata for selected nodes
        return {
            type: 'selection',
            nodes: selection.map(node => extractNodeMetadata(node))
        };
    }
}
function extractPageMetadata(page) {
    return {
        type: 'page',
        id: page.id,
        name: page.name,
        children: page.children.map(child => extractNodeMetadata(child))
    };
}
function isFillArray(fills) {
    return fills !== figma.mixed && Array.isArray(fills);
}
function extractNodeMetadata(node) {
    var _a;
    const baseMetadata = {
        id: node.id,
        name: node.name,
        type: node.type,
        visible: node.visible,
    };
    // Add position and size if available
    if ('x' in node && 'y' in node) {
        baseMetadata.x = node.x;
        baseMetadata.y = node.y;
    }
    if ('width' in node && 'height' in node) {
        baseMetadata.width = node.width;
        baseMetadata.height = node.height;
    }
    // Extract layout properties for frames and components
    if (node.type === 'FRAME' || node.type === 'COMPONENT' || node.type === 'INSTANCE') {
        const frameNode = node;
        baseMetadata.layoutMode = frameNode.layoutMode;
        baseMetadata.primaryAxisSizingMode = frameNode.primaryAxisSizingMode;
        baseMetadata.counterAxisSizingMode = frameNode.counterAxisSizingMode;
        baseMetadata.paddingLeft = frameNode.paddingLeft;
        baseMetadata.paddingRight = frameNode.paddingRight;
        baseMetadata.paddingTop = frameNode.paddingTop;
        baseMetadata.paddingBottom = frameNode.paddingBottom;
        baseMetadata.itemSpacing = frameNode.itemSpacing;
        baseMetadata.layoutAlign = frameNode.layoutAlign;
        // Background color
        if (isFillArray(frameNode.fills) && frameNode.fills.length > 0) {
            baseMetadata.fills = extractFills(frameNode.fills);
        }
        // Border/stroke
        if (isFillArray(frameNode.strokes) && frameNode.strokes.length > 0) {
            baseMetadata.strokes = extractFills(frameNode.strokes);
            if (frameNode.strokeWeight !== figma.mixed) {
                baseMetadata.strokeWeight = frameNode.strokeWeight;
            }
        }
        // Corner radius
        if ('cornerRadius' in frameNode && frameNode.cornerRadius !== figma.mixed) {
            baseMetadata.cornerRadius = frameNode.cornerRadius;
        }
        // Children
        if ('children' in frameNode) {
            baseMetadata.children = frameNode.children.map(child => extractNodeMetadata(child));
        }
    }
    // Extract text properties
    if (node.type === 'TEXT') {
        const textNode = node;
        baseMetadata.characters = textNode.characters;
        // Handle mixed text properties
        if (textNode.fontSize !== figma.mixed) {
            baseMetadata.fontSize = textNode.fontSize;
        }
        if (textNode.fontName !== figma.mixed) {
            baseMetadata.fontName = textNode.fontName;
        }
        baseMetadata.textAlignHorizontal = textNode.textAlignHorizontal;
        baseMetadata.textAlignVertical = textNode.textAlignVertical;
        if (isFillArray(textNode.fills) && textNode.fills.length > 0) {
            baseMetadata.fills = extractFills(textNode.fills);
        }
    }
    // Extract vector/shape properties
    if (node.type === 'RECTANGLE' || node.type === 'ELLIPSE' || node.type === 'POLYGON' || node.type === 'VECTOR') {
        const shapeNode = node;
        if (isFillArray(shapeNode.fills) && shapeNode.fills.length > 0) {
            baseMetadata.fills = extractFills(shapeNode.fills);
        }
        if (isFillArray(shapeNode.strokes) && shapeNode.strokes.length > 0) {
            baseMetadata.strokes = extractFills(shapeNode.strokes);
            if (shapeNode.strokeWeight !== figma.mixed) {
                baseMetadata.strokeWeight = shapeNode.strokeWeight;
            }
        }
        if (node.type === 'RECTANGLE') {
            const rectNode = node;
            if (rectNode.cornerRadius !== figma.mixed) {
                baseMetadata.cornerRadius = rectNode.cornerRadius;
            }
        }
    }
    // Extract component/instance info
    if (node.type === 'COMPONENT') {
        const componentNode = node;
        baseMetadata.description = componentNode.description;
    }
    if (node.type === 'INSTANCE') {
        const instanceNode = node;
        baseMetadata.mainComponent = (_a = instanceNode.getMainComponentAsync) === null || _a === void 0 ? void 0 : _a.name;
    }
    // Extract constraints (for responsive behavior)
    if ('constraints' in node) {
        baseMetadata.constraints = node.constraints;
    }
    return baseMetadata;
}
function extractFills(fills) {
    return fills.map(fill => {
        if (fill.type === 'SOLID') {
            return {
                type: 'SOLID',
                color: {
                    r: Math.round(fill.color.r * 255),
                    g: Math.round(fill.color.g * 255),
                    b: Math.round(fill.color.b * 255),
                },
                opacity: fill.opacity || 1
            };
        }
        if (fill.type === 'GRADIENT_LINEAR' || fill.type === 'GRADIENT_RADIAL' || fill.type === 'GRADIENT_ANGULAR' || fill.type === 'GRADIENT_DIAMOND') {
            return {
                type: fill.type,
                opacity: fill.opacity || 1
            };
        }
        if (fill.type === 'IMAGE') {
            return {
                type: 'IMAGE',
                opacity: fill.opacity || 1,
                scaleMode: fill.scaleMode
            };
        }
        return { type: fill.type };
    });
}
// Initial load
figma.ui.postMessage({ type: 'ready' });

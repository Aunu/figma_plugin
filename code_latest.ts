// ============================================
// SUMMARY GENERATION
// ============================================

function generateSummary(
  structure: StructuralMetadata,
  designTokens: DesignTokens,
  components: ComponentMapping[],
  semanticUI: SemanticUIMapping[],
  domainIntent: DomainIntent
): MetadataSummary {
  const nodeCount = countTotalNodes(structure);
  const buttons = semanticUI.filter(s => s.interactionType === "button");
  const inputs = semanticUI.filter(s => s.interactionType === "input");
  
  // Get top 3 most used colors
  const primaryColors = designTokens.colors
    .slice(0, 3)
    .map(c => c.value);
  
  // Determine complexity
  let complexity: "simple" | "moderate" | "complex" = "simple";
  if (nodeCount > 50 || components.length > 10) {
    complexity = "complex";
  } else if (nodeCount > 20 || components.length > 5) {
    complexity = "moderate";
  }
  
  // Generate suggested HTML structure
  const htmlStructure = generateHTMLStructure(semanticUI);
  
  return {
    componentName: structure.name,
    componentType: structure.isComponent ? "component" : structure.isInstance ? "instance" : "frame",
    totalNodes: nodeCount,
    totalColors: designTokens.colors.length,
    totalTypographyStyles: designTokens.typography.length,
    totalComponents: components.filter(c => c.componentType === "instance").length,
    hasAutoLayout: !!structure.autoLayout,
    detectedDomain: domainIntent.businessContext.domain,
    detectedOperation: domainIntent.businessContext.crudOperation,
    formFieldCount: domainIntent.formFields.length,
    buttonCount: buttons.length,
    inputFieldCount: inputs.length,
    primaryColors,
    suggestedHTMLStructure: htmlStructure,
    complexity,
  };
}

function countTotalNodes(structure: StructuralMetadata): number {
  let count = 1;
  if (structure.children) {
    structure.children.forEach(child => {
      count += countTotalNodes(child);
    });
  }
  return count;
}

function generateHTMLStructure(semanticUI: SemanticUIMapping[]): string {
  const elements = semanticUI.map(s => s.htmlElement);
  const uniqueElements = [...new Set(elements)];
  
  // Create a simple structure suggestion
  const hasForm = elements.includes("input");
  const hasButton = elements.includes("button");
  
  if (hasForm && hasButton) {
    return "<form>\n  <input />\n  <button>Submit</button>\n</form>";
  } else if (hasButton) {
    return "<div>\n  <button>Action</button>\n</div>";
  } else {
    return `<div>\n  ${uniqueElements.slice(0, 3).map(e => `<${e}>`).join('\n  ')}\n</div>`;
  }
}

// ============================================
// FIGMA PLUGIN: Complete Metadata Extractor
// ============================================
// This extracts ALL metadata layers from Figma designs
// File: code.ts (Main plugin file)

// ============================================
// INTERFACES & TYPES
// ============================================

interface MetadataExtraction {
  summary: MetadataSummary;
  structure: StructuralMetadata;
  designTokens: DesignTokens;
  components: ComponentMapping[];
  semanticUI: SemanticUIMapping[];
  domainIntent: DomainIntent;
}

interface MetadataSummary {
  componentName: string;
  componentType: string;
  totalNodes: number;
  totalColors: number;
  totalTypographyStyles: number;
  totalComponents: number;
  hasAutoLayout: boolean;
  detectedDomain: string;
  detectedOperation?: string;
  formFieldCount: number;
  buttonCount: number;
  inputFieldCount: number;
  primaryColors: string[];
  suggestedHTMLStructure: string;
  complexity: "simple" | "moderate" | "complex";
}

interface StructuralMetadata {
  id: string;
  name: string;
  type: string;
  hierarchy: HierarchyNode;
  autoLayout?: AutoLayoutData;
  children: StructuralMetadata[];
  isComponent: boolean;
  isInstance: boolean;
  variantProperties?: Record<string, string>;
}

interface HierarchyNode {
  depth: number;
  path: string[];
  parentId: string | null;
  index: number;
}

interface AutoLayoutData {
  mode: "HORIZONTAL" | "VERTICAL" | "NONE";
  padding: { top: number; right: number; bottom: number; left: number };
  itemSpacing: number;
  counterAxisSpacing?: number;
  primaryAxisAlignItems: string;
  counterAxisAlignItems: string;
  primaryAxisSizingMode: string;
  counterAxisSizingMode: string;
}

interface DesignTokens {
  colors: ColorToken[];
  spacing: SpacingToken[];
  typography: TypographyToken[];
  radii: RadiiToken[];
  borders: BorderToken[];
  shadows: ShadowToken[];
}

interface ColorToken {
  id: string;
  name: string;
  value: string;
  rgb: { r: number; g: number; b: number; a: number };
  usage: string[];
}

interface SpacingToken {
  id: string;
  name: string;
  value: number;
  unit: string;
  usage: "padding" | "margin" | "gap" | "itemSpacing";
}

interface TypographyToken {
  id: string;
  name: string;
  fontFamily: string;
  fontSize: number;
  fontWeight: number;
  lineHeight: number | string;
  letterSpacing: number;
  textCase?: string;
  textDecoration?: string;
}

interface RadiiToken {
  id: string;
  name: string;
  value: number | { topLeft: number; topRight: number; bottomRight: number; bottomLeft: number };
}

interface BorderToken {
  id: string;
  name: string;
  width: number;
  color: string;
  style: string;
}

interface ShadowToken {
  id: string;
  name: string;
  type: "DROP_SHADOW" | "INNER_SHADOW";
  color: string;
  offset: { x: number; y: number };
  blur: number;
  spread: number;
}

interface ComponentMapping {
  nodeId: string;
  nodeName: string;
  componentType: "instance" | "component" | "frame";
  componentName?: string;
  variantProperties?: Record<string, string>;
  designSystemOrigin?: string;
  props?: Record<string, any>;
  state?: string;
}

interface SemanticUIMapping {
  nodeId: string;
  nodeName: string;
  semanticType: string;
  htmlElement: string;
  ariaRole?: string;
  interactionType?: "button" | "input" | "link" | "container" | "text" | "image";
  confidence: number;
}

interface DomainIntent {
  variables: VariableMapping[];
  formFields: FormFieldMapping[];
  bindings: DataBinding[];
  businessContext: BusinessContext;
}

interface VariableMapping {
  nodeId: string;
  nodeName: string;
  suggestedVariableName: string;
  variableType: "state" | "prop" | "computed" | "constant";
  dataType: "string" | "number" | "boolean" | "object" | "array" | "function";
}

interface FormFieldMapping {
  nodeId: string;
  fieldName: string;
  fieldType: "text" | "email" | "password" | "number" | "select" | "checkbox" | "radio" | "textarea";
  validation?: string[];
  placeholder?: string;
  label?: string;
  required: boolean;
}

interface DataBinding {
  nodeId: string;
  bindingType: "input" | "output" | "two-way";
  eventType?: string;
  dataPath: string;
}

interface BusinessContext {
  domain: string;
  entityType?: string;
  crudOperation?: "create" | "read" | "update" | "delete" | "list";
  userIntent?: string;
}

// ============================================
// LAYER A: STRUCTURAL METADATA EXTRACTOR
// ============================================

function extractStructuralMetadata(
  node: SceneNode,
  depth: number = 0,
  path: string[] = [],
  parentId: string | null = null,
  index: number = 0
): StructuralMetadata {
  const metadata: StructuralMetadata = {
    id: node.id,
    name: node.name,
    type: node.type,
    hierarchy: {
      depth,
      path: [...path, node.name],
      parentId,
      index,
    },
    children: [],
    isComponent: node.type === "COMPONENT" || node.type === "COMPONENT_SET",
    isInstance: node.type === "INSTANCE",
  };

  // Extract variant properties for instances
  if (node.type === "INSTANCE") {
    const instance = node as InstanceNode;
    metadata.variantProperties = instance.variantProperties || undefined;
  }

  // Extract auto-layout data
  if ("layoutMode" in node && node.layoutMode !== "NONE") {
    metadata.autoLayout = {
      mode: node.layoutMode as "HORIZONTAL" | "VERTICAL",
      padding: {
        top: node.paddingTop || 0,
        right: node.paddingRight || 0,
        bottom: node.paddingBottom || 0,
        left: node.paddingLeft || 0,
      },
      itemSpacing: node.itemSpacing || 0,
      counterAxisSpacing: node.counterAxisSpacing || undefined,
      primaryAxisAlignItems: node.primaryAxisAlignItems || "MIN",
      counterAxisAlignItems: node.counterAxisAlignItems || "MIN",
      primaryAxisSizingMode: node.primaryAxisSizingMode || "AUTO",
      counterAxisSizingMode: node.counterAxisSizingMode || "AUTO",
    };
  }

  // Recursively extract children
  if ("children" in node) {
    metadata.children = node.children.map((child, idx) =>
      extractStructuralMetadata(child, depth + 1, [...path, node.name], node.id, idx)
    );
  }

  return metadata;
}

// ============================================
// LAYER B: DESIGN TOKENS EXTRACTOR
// ============================================

function extractDesignTokens(node: SceneNode): DesignTokens {
  const tokens: DesignTokens = {
    colors: [],
    spacing: [],
    typography: [],
    radii: [],
    borders: [],
    shadows: [],
  };

  function traverse(n: SceneNode, usage: string[] = []) {
    // Extract colors
    if ("fills" in n && Array.isArray(n.fills)) {
      n.fills.forEach((fill, idx) => {
        if (fill.type === "SOLID" && fill.visible !== false) {
          const rgb = fill.color;
          tokens.colors.push({
            id: `${n.id}-fill-${idx}`,
            name: `${n.name}/fill`,
            value: rgbToHex(rgb.r, rgb.g, rgb.b),
            rgb: { r: rgb.r, g: rgb.g, b: rgb.b, a: fill.opacity || 1 },
            usage: [...usage, n.name],
          });
        }
      });
    }

    // Extract strokes (borders)
    if ("strokes" in n && Array.isArray(n.strokes) && n.strokes.length > 0) {
      n.strokes.forEach((stroke, idx) => {
        if (stroke.type === "SOLID") {
          const rgb = stroke.color;
          tokens.borders.push({
            id: `${n.id}-border-${idx}`,
            name: `${n.name}/border`,
            width: "strokeWeight" in n ? (n.strokeWeight as number) : 1,
            color: rgbToHex(rgb.r, rgb.g, rgb.b),
            style: "strokeAlign" in n ? (n.strokeAlign as string) : "INSIDE",
          });
        }
      });
    }

    // Extract spacing (padding, gaps)
    if ("layoutMode" in n && n.layoutMode !== "NONE") {
      if (n.itemSpacing) {
        tokens.spacing.push({
          id: `${n.id}-spacing-item`,
          name: `${n.name}/itemSpacing`,
          value: n.itemSpacing,
          unit: "px",
          usage: "itemSpacing",
        });
      }

      if (n.paddingTop || n.paddingRight || n.paddingBottom || n.paddingLeft) {
        tokens.spacing.push({
          id: `${n.id}-spacing-padding`,
          name: `${n.name}/padding`,
          value: n.paddingTop || 0,
          unit: "px",
          usage: "padding",
        });
      }
    }

    // Extract typography
    if (n.type === "TEXT") {
      const textNode = n as TextNode;
      
      // Helper to check for mixed values
      const isMixed = (value: any) => value === figma.mixed || typeof value === 'symbol';
      
      let fontFamily = "Mixed";
      let fontWeight = 400;
      
      if (!isMixed(textNode.fontName)) {
        const font = textNode.fontName as FontName;
        fontFamily = font.family;
        const weightMatch = font.style.match(/\d+/);
        fontWeight = weightMatch ? parseInt(weightMatch[0]) : 400;
      }
      
      // Normalize lineHeight to number|string and letterSpacing to number to satisfy TypographyToken types
      let computedLineHeight: number | string = "auto";
      if (!isMixed(textNode.lineHeight)) {
        if (typeof textNode.lineHeight === "object" && "value" in (textNode.lineHeight as any)) {
          computedLineHeight = (textNode.lineHeight as any).value;
        } else {
          computedLineHeight = (textNode.lineHeight as any) as number | string;
        }
      }

      let computedLetterSpacing = 0;
      if (!isMixed(textNode.letterSpacing)) {
        if (typeof textNode.letterSpacing === "object" && "value" in (textNode.letterSpacing as any)) {
          computedLetterSpacing = Number((textNode.letterSpacing as any).value) || 0;
        } else if (typeof textNode.letterSpacing === "number") {
          computedLetterSpacing = textNode.letterSpacing as number;
        } else {
          computedLetterSpacing = Number(textNode.letterSpacing as any) || 0;
        }
      }

      const computedFontSize = !isMixed(textNode.fontSize) ? (textNode.fontSize as number) : 16;
      
      tokens.typography.push({
        id: n.id,
        name: n.name,
        fontFamily: fontFamily,
        fontSize: computedFontSize,
        fontWeight: fontWeight,
        lineHeight: computedLineHeight,
        letterSpacing: computedLetterSpacing,
        textCase: !isMixed(textNode.textCase) ? String(textNode.textCase) : undefined,
        textDecoration: !isMixed(textNode.textDecoration) ? String(textNode.textDecoration) : undefined,
      });
    }

    // Extract corner radius
    if ("cornerRadius" in n && n.cornerRadius !== undefined) {
      const radius = n.cornerRadius;
      
      // Check if it's a symbol (mixed)
      if (typeof radius === 'symbol') {
        // Mixed corner radius - check individual corners
        if ("topLeftRadius" in n) {
          tokens.radii.push({
            id: `${n.id}-radius`,
            name: `${n.name}/radius`,
            value: {
              topLeft: n.topLeftRadius || 0,
              topRight: n.topRightRadius || 0,
              bottomRight: n.bottomRightRadius || 0,
              bottomLeft: n.bottomLeftRadius || 0,
            },
          });
        }
      } else if (typeof radius === "number") {
        tokens.radii.push({
          id: `${n.id}-radius`,
          name: `${n.name}/radius`,
          value: radius,
        });
      }
    }

    // Extract shadows
    if ("effects" in n && Array.isArray(n.effects)) {
      n.effects.forEach((effect, idx) => {
        if ((effect.type === "DROP_SHADOW" || effect.type === "INNER_SHADOW") && effect.visible) {
          tokens.shadows.push({
            id: `${n.id}-shadow-${idx}`,
            name: `${n.name}/shadow`,
            type: effect.type,
            color: rgbToHex(effect.color.r, effect.color.g, effect.color.b),
            offset: { x: effect.offset.x, y: effect.offset.y },
            blur: effect.radius,
            spread: effect.spread || 0,
          });
        }
      });
    }

    // Traverse children
    if ("children" in n) {
      n.children.forEach((child) => traverse(child, [...usage, n.name]));
    }
  }

  traverse(node);
  return tokens;
}

// ============================================
// LAYER C: COMPONENT MAPPING
// ============================================

async function extractComponentMapping(node: SceneNode): Promise<ComponentMapping[]> {
  const mappings: ComponentMapping[] = [];

  async function traverse(n: SceneNode) {
    const mapping: ComponentMapping = {
      nodeId: n.id,
      nodeName: n.name,
      componentType: n.type === "INSTANCE" ? "instance" : n.type === "COMPONENT" ? "component" : "frame",
    };

    if (n.type === "INSTANCE") {
      const instance = n as InstanceNode;
      const mainComponent = await instance.getMainComponentAsync();
      mapping.componentName = mainComponent?.name;
      mapping.variantProperties = instance.variantProperties || undefined;
      
      // Try to detect design system origin
      if (mainComponent?.parent) {
        mapping.designSystemOrigin = mainComponent.parent.name;
      }

      // Extract props from variant properties
      if (instance.variantProperties) {
        mapping.props = instance.variantProperties;
        mapping.state = instance.variantProperties.State || instance.variantProperties.state;
      }
    }

    mappings.push(mapping);

    if ("children" in n) {
      for (const child of n.children) {
        await traverse(child);
      }
    }
  }

  await traverse(node);
  return mappings;
}

// ============================================
// LAYER D: SEMANTIC UI MAPPING
// ============================================

function extractSemanticUIMapping(node: SceneNode): SemanticUIMapping[] {
  const mappings: SemanticUIMapping[] = [];

  function traverse(n: SceneNode) {
    const semantic = inferSemanticType(n);
    
    mappings.push({
      nodeId: n.id,
      nodeName: n.name,
      semanticType: semantic.type,
      htmlElement: semantic.htmlElement,
      ariaRole: semantic.ariaRole,
      interactionType: semantic.interactionType,
      confidence: semantic.confidence,
    });

    if ("children" in n) {
      n.children.forEach(traverse);
    }
  }

  traverse(node);
  return mappings;
}

function inferSemanticType(node: SceneNode): {
  type: string;
  htmlElement: string;
  ariaRole?: string;
  interactionType?: "button" | "input" | "link" | "container" | "text" | "image";
  confidence: number;
} {
  const name = node.name.toLowerCase();
  
  // Button detection
  if (
    name.includes("button") ||
    name.includes("btn") ||
    (node.type === "FRAME" && "reactions" in node && node.reactions && node.reactions.length > 0)
  ) {
    return {
      type: "Button",
      htmlElement: "button",
      ariaRole: "button",
      interactionType: "button",
      confidence: 0.9,
    };
  }

  // Input field detection
  if (
    name.includes("input") ||
    name.includes("field") ||
    name.includes("textbox") ||
    (node.type === "FRAME" && name.includes("email")) ||
    (node.type === "FRAME" && name.includes("password"))
  ) {
    return {
      type: "Input",
      htmlElement: "input",
      interactionType: "input",
      confidence: 0.85,
    };
  }

  // Link detection
  if (name.includes("link") || name.includes("anchor")) {
    return {
      type: "Link",
      htmlElement: "a",
      interactionType: "link",
      confidence: 0.8,
    };
  }

  // Image detection
  if (node.type === "RECTANGLE" && "fills" in node) {
    const hasImageFill = (node.fills as Paint[]).some(
      (fill) => fill.type === "IMAGE"
    );
    if (hasImageFill || name.includes("image") || name.includes("img") || name.includes("photo")) {
      return {
        type: "Image",
        htmlElement: "img",
        interactionType: "image",
        confidence: 0.9,
      };
    }
  }

  // Text detection
  if (node.type === "TEXT") {
    if (name.includes("heading") || name.includes("title") || name.includes("h1") || name.includes("h2")) {
      return {
        type: "Heading",
        htmlElement: "h2",
        interactionType: "text",
        confidence: 0.9,
      };
    }
    return {
      type: "Text",
      htmlElement: "p",
      interactionType: "text",
      confidence: 0.95,
    };
  }

  // Container detection
  if (node.type === "FRAME" || node.type === "GROUP") {
    if (name.includes("card")) {
      return {
        type: "Card",
        htmlElement: "div",
        ariaRole: "article",
        interactionType: "container",
        confidence: 0.85,
      };
    }
    if (name.includes("nav") || name.includes("menu")) {
      return {
        type: "Navigation",
        htmlElement: "nav",
        ariaRole: "navigation",
        interactionType: "container",
        confidence: 0.9,
      };
    }
    return {
      type: "Container",
      htmlElement: "div",
      interactionType: "container",
      confidence: 0.7,
    };
  }

  // Default
  return {
    type: "Unknown",
    htmlElement: "div",
    confidence: 0.5,
  };
}

// ============================================
// LAYER E: DOMAIN INTENT EXTRACTION
// ============================================

function extractDomainIntent(node: SceneNode): DomainIntent {
  const variables: VariableMapping[] = [];
  const formFields: FormFieldMapping[] = [];
  const bindings: DataBinding[] = [];
  let businessContext: BusinessContext = {
    domain: "unknown",
  };

  function traverse(n: SceneNode, context: string[] = []) {
    const name = n.name.toLowerCase();

    // Detect business domain from node names
    if (name.includes("login") || name.includes("auth")) {
      businessContext.domain = "authentication";
      businessContext.crudOperation = "create";
    } else if (name.includes("dashboard") || name.includes("overview")) {
      businessContext.domain = "analytics";
      businessContext.crudOperation = "read";
    } else if (name.includes("profile") || name.includes("settings")) {
      businessContext.domain = "user-management";
      businessContext.crudOperation = "update";
    } else if (name.includes("form") || name.includes("create")) {
      businessContext.crudOperation = "create";
    } else if (name.includes("edit")) {
      businessContext.crudOperation = "update";
    } else if (name.includes("list") || name.includes("table")) {
      businessContext.crudOperation = "list";
    }

    // Detect form fields and variables
    if (
      name.includes("input") ||
      name.includes("field") ||
      name.includes("email") ||
      name.includes("password") ||
      name.includes("username")
    ) {
      const fieldType = detectFieldType(name);
      const variableName = generateVariableName(n.name);

      formFields.push({
        nodeId: n.id,
        fieldName: variableName,
        fieldType,
        validation: generateValidationRules(name, fieldType),
        placeholder: n.type === "TEXT" ? (n as TextNode).characters : undefined,
        label: findNearbyLabel(n),
        required: name.includes("required") || name.includes("*"),
      });

      variables.push({
        nodeId: n.id,
        nodeName: n.name,
        suggestedVariableName: variableName,
        variableType: "state",
        dataType: inferDataType(fieldType),
      });

      bindings.push({
        nodeId: n.id,
        bindingType: "two-way",
        eventType: "input",
        dataPath: variableName,
      });
    }

    // Detect buttons and event bindings
    if (name.includes("button") || name.includes("btn")) {
      const eventName = generateEventName(n.name);
      
      variables.push({
        nodeId: n.id,
        nodeName: n.name,
        suggestedVariableName: eventName,
        variableType: "prop",
        dataType: "function",
      });

      bindings.push({
        nodeId: n.id,
        bindingType: "output",
        eventType: "click",
        dataPath: eventName,
      });
    }

    // Detect display text that should be bound to data
    if (n.type === "TEXT" && !name.includes("label") && !name.includes("title")) {
      const textNode = n as TextNode;
      if (textNode.characters.includes("{{") || textNode.characters.includes("${")) {
        const varName = extractVariableFromText(textNode.characters);
        
        variables.push({
          nodeId: n.id,
          nodeName: n.name,
          suggestedVariableName: varName,
          variableType: "prop",
          dataType: "string",
        });

        bindings.push({
          nodeId: n.id,
          bindingType: "input",
          dataPath: varName,
        });
      }
    }

    if ("children" in n) {
      n.children.forEach((child) => traverse(child, [...context, n.name]));
    }
  }

  traverse(node);

  return {
    variables,
    formFields,
    bindings,
    businessContext,
  };
}

// ============================================
// HELPER FUNCTIONS
// ============================================

function sanitizeForPostMessage(obj: any): any {
  // Handle null and undefined
  if (obj === null || obj === undefined) {
    return obj;
  }

  // Handle symbols (like figma.mixed)
  if (typeof obj === 'symbol') {
    return 'MIXED';
  }

  // Handle arrays
  if (Array.isArray(obj)) {
    return obj.map(item => sanitizeForPostMessage(item));
  }

  // Handle objects
  if (typeof obj === 'object') {
    const sanitized: any = {};
    for (const key in obj) {
      if (obj.hasOwnProperty(key)) {
        sanitized[key] = sanitizeForPostMessage(obj[key]);
      }
    }
    return sanitized;
  }

  // Handle primitives (string, number, boolean)
  return obj;
}

function rgbToHex(r: number, g: number, b: number): string {
  const toHex = (n: number) => {
    const hex = Math.round(n * 255).toString(16);
    return hex.length === 1 ? "0" + hex : hex;
  };
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

function detectFieldType(name: string): FormFieldMapping["fieldType"] {
  if (name.includes("email")) return "email";
  if (name.includes("password")) return "password";
  if (name.includes("number") || name.includes("phone")) return "number";
  if (name.includes("select") || name.includes("dropdown")) return "select";
  if (name.includes("checkbox")) return "checkbox";
  if (name.includes("radio")) return "radio";
  if (name.includes("textarea") || name.includes("description")) return "textarea";
  return "text";
}

function generateVariableName(nodeName: string): string {
  return nodeName
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, "")
    .replace(/\s+/g, "_")
    .replace(/^_+|_+$/g, "");
}

function generateEventName(nodeName: string): string {
  const base = generateVariableName(nodeName);
  if (base.includes("submit")) return "onSubmit";
  if (base.includes("cancel")) return "onCancel";
  if (base.includes("save")) return "onSave";
  if (base.includes("delete")) return "onDelete";
  return `on${capitalize(base)}`;
}

function capitalize(str: string): string {
  return str.charAt(0).toUpperCase() + str.slice(1);
}

function extractVariableFromText(text: string): string {
  const match = text.match(/\{\{(.+?)\}\}|\$\{(.+?)\}/);
  return match ? (match[1] || match[2]).trim() : "data";
}

function generateValidationRules(name: string, fieldType: string): string[] {
  const rules: string[] = [];
  
  if (name.includes("required") || name.includes("*")) {
    rules.push("required");
  }
  
  if (fieldType === "email") {
    rules.push("email");
  }
  
  if (fieldType === "password") {
    rules.push("minLength:8");
  }
  
  if (name.includes("min")) {
    rules.push("min");
  }
  
  if (name.includes("max")) {
    rules.push("max");
  }
  
  return rules;
}

function findNearbyLabel(node: SceneNode): string | undefined {
  if (node.parent && "children" in node.parent) {
    const siblings = node.parent.children;
    const nodeIndex = siblings.indexOf(node as any);
    
    // Look for TEXT node before this input
    for (let i = nodeIndex - 1; i >= 0; i--) {
      const sibling = siblings[i];
      if (sibling.type === "TEXT") {
        return (sibling as TextNode).characters;
      }
    }
  }
  return undefined;
}

function inferDataType(fieldType: string): VariableMapping["dataType"] {
  if (fieldType === "number") return "number";
  if (fieldType === "checkbox") return "boolean";
  if (fieldType === "select") return "string";
  return "string";
}

// ============================================
async function extractAllMetadata(node: SceneNode): Promise<MetadataExtraction> {
  const structure = extractStructuralMetadata(node);
  const designTokens = extractDesignTokens(node);
  const components = await extractComponentMapping(node);
  const semanticUI = extractSemanticUIMapping(node);
  const domainIntent = extractDomainIntent(node);
  
  const summary = generateSummary(structure, designTokens, components, semanticUI, domainIntent);
  
  return {
    summary,
    structure,
    designTokens,
    components,
    semanticUI,
    domainIntent,
  };
}
 
// ============================================
// PLUGIN MAIN LOGIC
// ============================================

figma.showUI(__html__, { width: 400, height: 600 });

figma.ui.onmessage = async (msg) => {
  if (msg.type === "extract-metadata") {
    const selection = figma.currentPage.selection;

    if (selection.length === 0) {
      figma.ui.postMessage({
        type: "error",
        message: "Please select a frame or component",
      });
      return;
    }

    const node = selection[0];

    try {
      figma.ui.postMessage({
        type: "extracting",
        message: "Extracting metadata...",
      });

      const metadata = await extractAllMetadata(node);
      console.log("Extracted Metadata:", metadata);
      
      // Sanitize metadata to remove symbols and non-serializable values
      const sanitizedMetadata = sanitizeForPostMessage(metadata);

      figma.ui.postMessage({
        type: "metadata-extracted",
        metadata: sanitizedMetadata,
      });

      figma.notify("✅ Metadata extracted successfully!");
    } catch (error: any) {
      figma.ui.postMessage({
        type: "error",
        message: error.message,
      });
      figma.notify("❌ Error extracting metadata");
      console.error("Extraction error:", error);
    }
  }

  if (msg.type === "copy-metadata") {
    // This would be handled in the UI
  }

  if (msg.type === "close") {
    figma.closePlugin();
  }
};
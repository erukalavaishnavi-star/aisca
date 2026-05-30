const { GoogleGenAI } = require('@google/genai');

const apiKey = process.env.GEMINI_API_KEY;
let ai = null;

if (apiKey && apiKey !== 'your_gemini_api_key_here') {
  try {
    ai = new GoogleGenAI({ apiKey });
    console.log('🤖 AI Service: Gemini client initialized successfully');
  } catch (error) {
    console.error('❌ Failed to initialize GoogleGenAI client:', error);
  }
} else {
  console.log('⚠️ AI Service: GEMINI_API_KEY not set. Using local heuristics parser.');
}

/**
 * Parses unstructured complaints into structured attributes
 */
async function analyzeComplaint(text, source = 'text') {
  if (ai) {
    try {
      const prompt = `
        You are a logistics operations expert and AI complaint analyzer.
        Read this customer complaint from a logistics channel and extract structured insights.

        Complaint content:
        "${text}"

        Ingestion Channel:
        "${source}"

        You MUST respond with a single JSON object. Do not wrap the JSON in markdown formatting or any other text.
        Use this exact schema layout:
        {
          "issueType": "Delivery Delay" | "Damaged Goods" | "Lost Shipment" | "Incorrect Delivery" | "Billing Issue" | "Driver Behaviour" | "Tracking Issue" | "Documentation Issue",
          "subCategory": "Concise subcategory descriptor",
          "rootCause": "Analysis of why this happened in transit/operations",
          "priority": "Critical" | "High" | "Medium" | "Low",
          "sentiment": "Frustrated" | "Angry" | "Neutral" | "Disappointed",
          "responsibleTeam": "Operations" | "Customer Support" | "Finance" | "Fleet Management" | "Documentation Team",
          "nextAction": "Actionable task for the department",
          "summary": "Concise 1-sentence customer grievance summary (under 100 characters)"
        }

        SLA Priority Rules:
        - Critical: "Lost Shipment" or severe business halts / high financial losses.
        - High: "Delivery Delay" or "Damaged Goods".
        - Medium: "Documentation Issue" or "Tracking Issue".
        - Low: "Billing Issue", general questions.

        Responsible Team Rules:
        - Operations: Delivery delays, wrong addresses, scheduling bottlenecks.
        - Customer Support: Tracking issues, general requests, complaints about support agent response.
        - Finance: Billing, invoice errors, overcharges.
        - Fleet Management: Damaged goods, vehicle problems, driver behavior issues (rude, speeding).
        - Documentation Team: Customs paperwork, bills of lading, manifest errors.

        If the complaint is written in a language other than English, translate the complaint content internally and output the analysis fields in English.
      `;

      // Using gemini-2.5-flash as the latest standard model
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          temperature: 0.1
        }
      });

      const responseText = response.text || response.candidates?.[0]?.content?.parts?.[0]?.text;
      if (responseText) {
        return JSON.parse(responseText.trim());
      }
    } catch (error) {
      console.error('❌ Gemini analysis failed, using fallback metrics:', error);
    }
  }

  // Local Heuristics Fallback when API Key is missing or service throws an error
  return runLocalHeuristicParser(text);
}

/**
 * Generates resolution suggestions and drafts replies
 */
async function suggestResolution(complaintText, issueType) {
  if (ai) {
    try {
      const prompt = `
        You are a customer service operations specialist at a high-volume logistics and freight company.
        Review the following customer complaint and its classified Issue Type.
        Provide standard operating procedure (SOP) resolution steps and write response drafts.

        Complaint Content:
        "${complaintText}"

        Classified Issue Type:
        "${issueType}"

        You MUST respond with a single JSON object. Do not wrap in markdown tags.
        Required JSON format:
        {
          "resolutionSteps": [
            "Step 1 action item...",
            "Step 2 action item...",
            "Step 3 action item..."
          ],
          "drafts": {
            "email": "Professional, formal email draft resolving the issue...",
            "whatsapp": "Concise, polite message draft with cargo emojis..."
          }
        }
      `;

      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          temperature: 0.2
        }
      });

      const responseText = response.text || response.candidates?.[0]?.content?.parts?.[0]?.text;
      if (responseText) {
        return JSON.parse(responseText.trim());
      }
    } catch (error) {
      console.error('❌ Gemini resolution drafting failed, using fallback drafts:', error);
    }
  }

  return getLocalFallbackResolution(complaintText, issueType);
}

/**
 * Smart heuristic rule engine to parse issues without active LLM connections
 */
function runLocalHeuristicParser(text) {
  const content = text.toLowerCase();
  
  let issueType = 'Delivery Delay';
  let subCategory = 'Late Shipment';
  let rootCause = 'Transit schedule delay or traffic bottleneck';
  let priority = 'High';
  let sentiment = 'Frustrated';
  let responsibleTeam = 'Operations';
  let nextAction = 'Contact carrier dispatch to verify cargo GPS coordinates.';
  let summary = 'Customer reports shipping delays and seeks immediate delivery status updates.';

  if (content.includes('damage') || content.includes('broken') || content.includes('shattered') || content.includes('spoiled') || content.includes('wet')) {
    issueType = 'Damaged Goods';
    subCategory = 'Physical Cargo Damage';
    rootCause = 'Poor packaging, carrier mishandling or warehouse temperature breach';
    priority = 'High';
    sentiment = 'Angry';
    responsibleTeam = 'Fleet Management';
    nextAction = 'Initiate claims review and request photos of damaged cargo from destination hub.';
    summary = 'Customer reports receiving damaged items and requests replacement or insurance refund.';
  } else if (content.includes('lost') || content.includes('stolen') || content.includes('where is my') || content.includes('missing package')) {
    issueType = 'Lost Shipment';
    subCategory = 'Missing Consignment';
    rootCause = 'Misrouted trailer or misread barcode scanner labels at Hub center';
    priority = 'Critical';
    sentiment = 'Frustrated';
    responsibleTeam = 'Operations';
    nextAction = 'Conduct thorough warehouse search and trace container scan logs.';
    summary = 'Shipment is missing or tracking status is static. Urgent search requested.';
  } else if (content.includes('wrong') || content.includes('incorrect') || content.includes('someone else')) {
    issueType = 'Incorrect Delivery';
    subCategory = 'Wrong Address Dropoff';
    rootCause = 'Driver address misinterpretation or dispatch label swap';
    priority = 'High';
    sentiment = 'Disappointed';
    responsibleTeam = 'Fleet Management';
    nextAction = 'Instruct courier dispatch to reroute nearest driver for cross-collection.';
    summary = 'Delivery completed but customer claims they received incorrect items or a different order.';
  } else if (content.includes('bill') || content.includes('invoice') || content.includes('charge') || content.includes('refund') || content.includes('price')) {
    issueType = 'Billing Issue';
    subCategory = 'Invoice Discrepancy';
    rootCause = 'Fuel surcharge miscalculation or duplicate payment processing error';
    priority = 'Low';
    sentiment = 'Disappointed';
    responsibleTeam = 'Finance';
    nextAction = 'Send invoice audit request to the accounts receivable department.';
    summary = 'Customer queries billing amounts or disputes unauthorized shipping surcharges.';
  } else if (content.includes('driver') || content.includes('rude') || content.includes('speed') || content.includes('attitude')) {
    issueType = 'Driver Behaviour';
    subCategory = 'Courier Conduct';
    rootCause = 'Driver stress under tight delivery windows or professional service failure';
    priority = 'Medium';
    sentiment = 'Angry';
    responsibleTeam = 'Fleet Management';
    nextAction = 'Log driver incident report and schedule safety performance review.';
    summary = 'Customer reports unprofessional behavior by delivery driver during delivery drop-off.';
  } else if (content.includes('track') || content.includes('gps') || content.includes('website') || content.includes('login')) {
    issueType = 'Tracking Issue';
    subCategory = 'API Tracking Failure';
    rootCause = 'Server database latency or tracking device battery exhaustion';
    priority = 'Medium';
    sentiment = 'Neutral';
    responsibleTeam = 'Customer Support';
    nextAction = 'Verify device reporting status and reset vehicle tracking beacon.';
    summary = 'Customer unable to retrieve live tracking status online for their active freight.';
  } else if (content.includes('paper') || content.includes('customs') || content.includes('doc') || content.includes('manifest') || content.includes('permit')) {
    issueType = 'Documentation Issue';
    subCategory = 'Missing Customs Manifest';
    rootCause = 'Export office clerical delay or incomplete shipper declarations';
    priority = 'Medium';
    sentiment = 'Neutral';
    responsibleTeam = 'Documentation Team';
    nextAction = 'Request updated Bill of Lading and customs paperwork from export compliance staff.';
    summary = 'Shipment is held at boundary check due to incomplete customs clearance documents.';
  }

  // SLA overrides for Business Impact
  if (content.includes('lose money') || content.includes('factory halt') || content.includes('cancelling contract') || content.includes('shutting down')) {
    priority = 'Critical';
  }

  return {
    issueType,
    subCategory,
    rootCause,
    priority,
    sentiment,
    responsibleTeam,
    nextAction,
    summary
  };
}

/**
 * Standard resolution proposals database
 */
function getLocalFallbackResolution(text, issueType) {
  const templates = {
    'Delivery Delay': {
      resolutionSteps: [
        'Ping transit driver to confirm current traffic/road condition.',
        'Access fleet control panel to check real-time GPS coords.',
        'Contact receiver to supply a revised delivery ETA window.'
      ],
      drafts: {
        email: 'Dear Customer,\n\nWe sincerely apologize for the delay in your shipment delivery. We have contacted our fleet dispatch and confirmed a slight delay due to congestion. Your shipment is scheduled to arrive tomorrow morning.\n\nSincerely,\nOperations Team',
        whatsapp: 'Hi! We checked on your package. 🚚 There is a slight delay due to traffic, but your delivery is scheduled for tomorrow morning. Thank you for your patience!'
      }
    },
    'Damaged Goods': {
      resolutionSteps: [
        'Request pictures of package damage from customer.',
        'Create transit cargo liability claim ticket.',
        'Approve priority shipment replacement from warehousing.'
      ],
      drafts: {
        email: 'Dear Customer,\n\nWe are sorry to hear that your items arrived damaged. We have initiated a replacement order and logged a cargo claim ticket. Please reply with photos of the package for processing.\n\nWarm regards,\nFleet Operations Team',
        whatsapp: 'Oh no! 📦 We are so sorry for the damage. We have already initiated a replacement order. Could you share a quick photo of the damage? Thank you!'
      }
    },
    'Lost Shipment': {
      resolutionSteps: [
        'Cross-reference terminal barcodes in the distribution yard.',
        'Scan last transit trailer registration numbers.',
        'Escalate to terminal manager for manual package sweep.'
      ],
      drafts: {
        email: 'Dear Customer,\n\nWe apologize for the tracking inactivity on your order. We have escalated this to the transit yard manager to conduct a manual search of the last logged terminal. We will update you immediately.\n\nBest,\nOperations Manager',
        whatsapp: 'Hello! We are looking into this shipment immediately. 🔍 The terminal manager is conducting a manual search, and we will update you in an hour!'
      }
    }
  };

  return templates[issueType] || {
    resolutionSteps: [
      'Open ticket investigation timeline.',
      'Assign task coordinator from the responsible team.',
      'Establish resolution feedback cycle with client.'
    ],
    drafts: {
      email: 'Dear Customer,\n\nThank you for raising this issue. We have logged ticket investigation protocols and assigned our operations representative to resolve this promptly.\n\nRegards,\nCustomer Support Team',
      whatsapp: 'Hi! We received your ticket. 📝 Our team is on it right now and we will message you here with an update shortly.'
    }
  };
}

module.exports = {
  analyzeComplaint,
  suggestResolution
};

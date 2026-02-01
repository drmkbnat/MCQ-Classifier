import { MCQ } from '../types';

// Using the production URL provided
const N8N_WEBHOOK_URL = 'https://drmkbnat.app.n8n.cloud/webhook/mcq-process';

export const processMCQWithN8n = async (rawText: string, subjectId: string): Promise<MCQ> => {
  // Helper to create a fallback MCQ if the service fails
  const createFallbackMCQ = (inputText: string, errorMessage: string = "Service Unavailable"): MCQ => {
    const questionText = inputText.length > 100 ? inputText.substring(0, 100) + '...' : inputText;
    return {
      id: `mcq-fallback-${Date.now()}`,
      question: questionText.trim() || "Generated Question Placeholder",
      options: [
        "Generated Option 1",
        "Generated Option 2",
        "Generated Option 3",
        "Generated Option 4",
        "Generated Option 5"
      ],
      correctAnswerIndex: 2, // Default to middle
      explanation: `<p><strong>System Note:</strong> Content generated in offline mode. The AI service returned: <em>${errorMessage}</em>.</p>`,
      lectureId: null,
      subjectId: subjectId,
      status: 'unclassified',
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
  };

  try {
    let response: Response;

    // Simplified payload: sending just 'input' is often safer for n8n webhooks 
    // to avoid schema validation issues or payload size limits
    const payload = JSON.stringify({ 
      input: rawText
    });
    
    const headers = { 'Content-Type': 'application/json' };

    try {
      // Attempt 1: Direct connection
      response = await fetch(N8N_WEBHOOK_URL, {
        method: 'POST',
        headers,
        body: payload
      });
    } catch (directError) {
      console.warn('Direct n8n connection failed (likely CORS). Retrying with proxy...');
      
      // Attempt 2: CORS Proxy
      const proxyUrl = `https://corsproxy.io/?${encodeURIComponent(N8N_WEBHOOK_URL)}`;
      response = await fetch(proxyUrl, {
        method: 'POST',
        headers,
        body: payload
      });
    }

    if (!response.ok) {
      // If server returns 500, it means n8n workflow failed. 
      // We throw here to be caught by the outer catch block.
      throw new Error(`n8n Server Error: ${response.status} ${response.statusText}`);
    }

    const data = await response.json();
    console.log('n8n response:', data);

    // Initialize partial MCQ
    const parsedMCQ: Partial<MCQ> = {
      id: `mcq-${Date.now()}`,
      lectureId: null,
      subjectId: subjectId,
      status: 'unclassified',
      createdAt: Date.now(),
      updatedAt: Date.now(),
      options: [],
      correctAnswerIndex: 0,
      explanation: ''
    };

    // Strategy 1: Check for structured JSON (preferred)
    if (data.question && Array.isArray(data.options)) {
       parsedMCQ.question = data.question;
       parsedMCQ.options = data.options;
       
       if (data.correctAnswerIndex !== undefined) {
          parsedMCQ.correctAnswerIndex = Number(data.correctAnswerIndex);
       }
       
       if (data.explanation) parsedMCQ.explanation = data.explanation;

       if (parsedMCQ.options && parsedMCQ.options.length > 0) {
          return parsedMCQ as MCQ;
       }
    }

    // Strategy 2: Parse text from Q/O/C/E format
    let contentString = '';
    if (typeof data === 'string') {
        contentString = data;
    } else if (typeof data === 'object') {
        // Check common fields where n8n/AI might dump the text
        contentString = data.output || data.text || data.content || data.result || (data[0] && data[0].output) || '';
        
        if (!contentString) {
             contentString = JSON.stringify(data);
        }
    }

    contentString = contentString.replace(/\\n/g, '\n');

    // Parse Q) ...
    const qMatch = contentString.match(/Q\)\s*([\s\S]*?)(?=\nO\)|$)/i);
    if (qMatch) parsedMCQ.question = qMatch[1].trim();

    // Parse O) ...
    const oMatches = [...contentString.matchAll(/O\)\s*([^\n]*)/gi)];
    if (oMatches.length > 0) {
        parsedMCQ.options = oMatches.map(m => m[1].trim());
    }

    // Parse C) ... (Assuming 1-based index 1-5)
    const cMatch = contentString.match(/C\)\s*(\d+)/i);
    if (cMatch) {
        parsedMCQ.correctAnswerIndex = parseInt(cMatch[1], 10) - 1;
    }

    // Parse E) ...
    const eMatch = contentString.match(/E\)\s*([\s\S]*)/i);
    if (eMatch) {
        parsedMCQ.explanation = eMatch[1].trim();
    }

    if (parsedMCQ.question && parsedMCQ.options && parsedMCQ.options.length > 0) {
        return parsedMCQ as MCQ;
    }

    // If parsing fails
    console.warn("Could not parse valid MCQ from n8n response. Data received:", data);
    return createFallbackMCQ(rawText, "Unrecognized Response Format");

  } catch (error: any) {
    // Log as warning to not alarm developers/users, since fallback handles it.
    console.warn('n8n processing failed, using fallback.', error.message);
    return createFallbackMCQ(rawText, error.message || 'Connection Failed');
  }
};
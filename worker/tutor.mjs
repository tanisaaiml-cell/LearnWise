export async function tutor(request) {

  const send = (data, status = 200) =>
    Response.json(data, {
      status,
      headers: {
        'Cache-Control': 'no-store'
      }
    });

  // Check user authentication
  if (!request.headers.get('oai-authenticated-user-id')) {
    return send({
      error: 'Authentication required.'
    }, 401);
  }

  // Validate request
  if (
    request.method !== 'POST' ||
    request.headers.get('origin') !== new URL(request.url).origin ||
    !request.headers.get('content-type')?.startsWith('application/json')
  ) {
    return send({
      error: 'Invalid request.'
    }, 403);
  }

  try {

    const raw = await request.text();

    if (raw.length > 20000) {
      return send({
        error: 'Question is too long.'
      }, 413);
    }

    const data = JSON.parse(raw);

    const key = typeof data.key === 'string'
      ? data.key.trim()
      : '';

    const prompt = typeof data.prompt === 'string'
      ? data.prompt.trim()
      : '';

    // Updated Gemini API key validation
    if (
      !key ||
      key.length < 15 ||
      key.length > 512 ||
      !/^[\x21-\x7E]+$/.test(key)
    ) {
      return send({
        error: 'Gemini API key is missing or has an invalid format.'
      }, 400);
    }

    // Validate question
    if (!prompt) {
      return send({
        error: 'Gemini requires a question.'
      }, 400);
    }

    const root =
      'https://generativelanguage.googleapis.com/v1beta/models';

    const headers = {
      'Content-Type': 'application/json',
      'x-goog-api-key': key
    };

    // Handle Gemini API errors
    const handleError = (response) => {

      switch (response.status) {

        case 400:
          return send({
            error: 'Gemini request rejected. Check your API key and request.'
          }, 400);

        case 401:
          return send({
            error: 'Gemini authentication failed.'
          }, 401);

        case 403:
          return send({
            error: 'Gemini access denied. Check your API permissions.'
          }, 403);

        case 404:
          return send({
            error: 'Gemini model is unavailable.'
          }, 404);

        case 429:
          return send({
            error: 'Gemini quota exceeded. Please try again later.'
          }, 429);

        case 503:
          return send({
            error: 'Gemini service is temporarily unavailable.'
          }, 503);

        default:
          return send({
            error: 'Gemini server error. Please try again.'
          }, 502);
      }
    };

    // Fetch available Gemini models
    const listResponse = await fetch(
      root + '?pageSize=100',
      {
        method: 'GET',
        headers,
        signal: AbortSignal.timeout(15000)
      }
    );

    if (!listResponse.ok) {
      return handleError(listResponse);
    }

    const modelData = await listResponse.json();

    // Find compatible Gemini Flash models
    const models = (modelData.models || [])
      .filter(model =>
        /^models\/gemini-\d+(\.\d+)?-flash(-lite)?$/.test(
          model.name
        ) &&
        model.supportedGenerationMethods?.includes(
          'generateContent'
        )
      )
      .sort((a, b) =>
        b.name.localeCompare(
          a.name,
          undefined,
          { numeric: true }
        )
      );

    // Automatically select an available model
    const selectedModel =
      models.find(model =>
        model.name.endsWith('-flash')
      ) || models[0];

    if (!selectedModel) {
      return send({
        error: 'Gemini Flash is unavailable for this API key.'
      }, 503);
    }

    const modelName = selectedModel.name.replace(
      'models/',
      ''
    );

    // Generate AI response
    const apiURL =
      `${root}/${modelName}:generateContent`;

    const response = await fetch(apiURL, {

      method: 'POST',

      headers,

      body: JSON.stringify({

        systemInstruction: {
          parts: [
            {
              text: `You are LearnWise AI, a personalized
              academic assistant for students.

              Explain concepts clearly and accurately.
              Use simple English.
              Provide examples when useful.
              Include programming code when requested.
              Support academic questions across subjects.
              Provide step-by-step explanations.
              Be encouraging and student-friendly.
              Do not invent facts.
              Follow requested JSON formats exactly when
              generating study plans or quizzes.`
            }
          ]
        },

        contents: [
          {
            role: 'user',
            parts: [
              {
                text: prompt
              }
            ]
          }
        ],

        generationConfig: {
          temperature: 0.5,
          maxOutputTokens: 4096
        }

      }),

      signal: AbortSignal.timeout(45000)

    });

    if (!response.ok) {
      return handleError(response);
    }

    const result = await response.json();

    // Extract generated answer
    const answer = result.candidates?.[0]
      ?.content
      ?.parts
      ?.filter(part => !part.thought)
      ?.map(part => part.text || '')
      ?.join('\n')
      ?.trim();

    if (!answer) {
      return send({
        error: 'Gemini returned no answer. Please rephrase your question.'
      }, 502);
    }

    // Return response to LearnWise
    return send({
      answer,
      model: modelName
    });

  } catch (error) {

    if (
      error.name === 'TimeoutError' ||
      error.name === 'AbortError'
    ) {
      return send({
        error: 'Gemini request timed out. Please try again.'
      }, 504);
    }

    if (error instanceof SyntaxError) {
      return send({
        error: 'Gemini received an invalid JSON response or request.'
      }, 400);
    }

    return send({
      error: 'Gemini connection failed. Check your internet connection.'
    }, 502);

  }
}
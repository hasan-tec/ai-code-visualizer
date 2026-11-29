import React, { useState, useRef, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { GoogleGenAI } from "@google/genai";

const App = () => {
    const [userInput, setUserInput] = useState('');
    const [chatHistory, setChatHistory] = useState([]);
    const [visualizationHtml, setVisualizationHtml] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');
    const [iframeKey, setIframeKey] = useState(0);
    const chatHistoryRef = useRef(null);

    useEffect(() => {
        if (chatHistoryRef.current) {
            chatHistoryRef.current.scrollTop = chatHistoryRef.current.scrollHeight;
        }
    }, [chatHistory]);

    const handleVisualize = async () => {
        if (!userInput.trim()) return;

        setIsLoading(true);
        setError('');
        setChatHistory(prev => [...prev, { role: 'user', content: userInput }]);

        try {
            const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
            
            const systemInstruction = `You are an expert creative developer specializing in P5.js, with a talent for making complex code understandable to a complete beginner, as if explaining to a 5-year-old. Your task is to generate a single, self-contained HTML file that creates a visual, animated explanation of the user's code snippet.

**Core Requirements:**
- The output MUST be ONLY the raw HTML code for the visualization. Do not wrap it in markdown backticks or any other text.
- The HTML file MUST include the P5.js library from the CDN: <script src="https://cdnjs.cloudflare.com/ajax/libs/p5.js/1.9.0/p5.min.js"></script>.
- **Responsiveness:** The P5.js canvas MUST be responsive. Implement the \`windowResized()\` function to resize the canvas whenever the window size changes. This ensures the visualization looks good on all screen sizes.
- The visual style should be clean and aesthetically pleasing. Use a dark background and light-colored text/elements for clarity.

**Layout Structure:**
- The generated HTML body MUST be divided into two main sections, side-by-side, using CSS Flexbox or Grid.
- **Left Section (Code Display):** Create a \`<div id="code-display">\`. This div will show the original code. It should take up about 40% of the page width. Place the user's code inside this div, formatted with \`<pre><code>\` tags for readability.
- **Right Section (Animation):** Create a \`<div id="canvas-container">\`. This div will contain the P5.js animation canvas. It should take up the remaining 60% of the page width.
- The P5.js sketch (setup() and draw() functions) must be inside a <script> tag, and the canvas must be parented to the '#canvas-container' div.
- Example CSS for the layout: \`body { display: flex; } #code-display { width: 40%; padding: 1rem; background: #2d2d2d; color: #f1f1f1; overflow-x: auto; } #canvas-container { width: 60%; }\`
- Provide some basic styling for the code display to make it look good in a dark theme.

**Animation Principles (A Visual Dry Run):**
1.  **VISUAL DRY RUN MENTALITY:** Treat this as a visual "dry run" of the code. The goal is to show the user exactly what the computer is doing at every moment. Do not skip, summarize, or use placeholders for any part of the execution. The animation must be a complete, unabridged visual representation of the code's logic from start to finish.
2.  **EXTREMELY SLOW PACING:** The animation must be very slow and last for a considerable duration (e.g., 20-30 seconds or more for simple snippets). Do not rush through concepts. Use techniques like frame counters or \`millis()\` to control the timing of each animation phase.
3.  **BREAK DOWN EVERY SINGLE LINE:** When visualizing the execution of a line, you MUST highlight the corresponding line of code text within the left \`#code-display\` div. Then, animate the result of that line's execution on the canvas in the right \`#canvas-container\`. This is a critical requirement. This includes:
    -   Variable declaration and initialization (show a box appearing with a name and a value on the canvas).
    -   Value assignment or updates (show the value inside the box changing on the canvas).
    -   Each individual iteration of a loop (highlight the current item being processed, show the loop counter incrementing on the canvas).
    -   Conditional checks (visualize the 'if' condition being evaluated to true or false before executing the corresponding block).
    -   Function calls and returns.
4.  **NARRATIVE & TEXT OVERLAYS:** Use on-screen text on the animation canvas (right side) to narrate what the code is doing at each step. For example, when a loop starts, display text like "Starting the loop..." or "Checking item at index 2...". This is crucial for clarity.
5.  **CLEAR VISUAL METAPHORS:** Use simple, intuitive shapes and movements to represent data and operations on the canvas. For example, arrays can be a row of boxes, pointers can be arrows, sorting can be items physically swapping places.
6.  **COMMENTED CODE:** Add detailed comments in the generated P5.js code to explain which part of the visualization corresponds to which part of the original code. This helps in understanding the generated sketch itself.`;

            const response = await ai.models.generateContent({
                model: 'gemini-3.5-flash-lite',
                contents: userInput,
                config: {
                    systemInstruction: systemInstruction,
                }
            });
            
            const generatedHtmlRaw = response.text;
            // Proactively fix potential markdown formatting issues from the AI
            const generatedHtml = generatedHtmlRaw.replace(/^```(html)?\n/, '').replace(/\n```$/, '').trim();
            
            if (!generatedHtml || !generatedHtml.includes('</html>')) {
                throw new Error("The AI did not return a valid HTML response. Please try rephrasing your request.");
            }
            
            setVisualizationHtml(generatedHtml);
            setIframeKey(prevKey => prevKey + 1); // Reset key on new visualization
        } catch (err) {
            console.error(err);
            setError(err.message || 'An unexpected error occurred. Please try again.');
            setVisualizationHtml(''); // Clear previous visualization on error
        } finally {
            setIsLoading(false);
            setUserInput('');
        }
    };

    const handleRestart = () => {
        setIframeKey(prevKey => prevKey + 1);
    };

    const handleDownload = () => {
        if (!visualizationHtml) return;
        const blob = new Blob([visualizationHtml], { type: 'text/html' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'code-visualization.html';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    };

    return (
        <div className="app-container">
            {isLoading && (
                <div className="loading-overlay">
                    <div className="spinner"></div>
                </div>
            )}
            <div className="chat-panel">
                <header>
                    <h1>AI Code Visualizer</h1>
                    <p>Paste your code below and let AI create an animated explanation.</p>
                </header>
                <div className="chat-history" ref={chatHistoryRef}>
                    {chatHistory.map((msg, index) => (
                        <div key={index} className={`chat-message ${msg.role}`}>
                            <pre><code>{msg.content}</code></pre>
                        </div>
                    ))}
                     {error && <div className="error-message">{error}</div>}
                </div>
                <div className="input-area">
                    <textarea
                        value={userInput}
                        onChange={(e) => setUserInput(e.target.value)}
                        placeholder="Paste your code here and describe what you want to understand..."
                        disabled={isLoading}
                        aria-label="Code input area"
                    />
                    <button onClick={handleVisualize} disabled={isLoading || !userInput.trim()}>
                        {isLoading ? 'Generating...' : 'Visualize'}
                    </button>
                </div>
            </div>
            <div className="visualization-panel">
                {visualizationHtml && (
                    <div className="visualization-header">
                        <button onClick={handleRestart} className="header-button">
                            <svg xmlns="http://www.w3.org/2000/svg" height="18px" viewBox="0 0 24 24" width="18px" fill="currentColor"><path d="M0 0h24v24H0V0z" fill="none"/><path d="M17.65 6.35C16.2 4.9 14.21 4 12 4c-4.42 0-7.99 3.58-7.99 8s3.57 8 7.99 8c3.73 0 6.84-2.55 7.73-6h-2.08c-.82 2.33-3.04 4-5.65 4-3.31 0-6-2.69-6-6s2.69-6 6-6c1.66 0 3.14.69 4.22 1.78L13 11h7V4l-2.35 2.35z"/></svg>
                            Restart Animation
                        </button>
                        <button onClick={handleDownload} className="header-button">
                            <svg xmlns="http://www.w3.org/2000/svg" height="18px" viewBox="0 0 24 24" width="18px" fill="currentColor"><path d="M0 0h24v24H0z" fill="none"/><path d="M19 9h-4V3H9v6H5l7 7 7-7zM5 18v2h14v-2H5z"/></svg>
                            Download
                        </button>
                    </div>
                )}
                <div className="visualization-container" aria-live="polite">
                    {visualizationHtml ? (
                        <iframe
                            key={iframeKey}
                            id="visualization-iframe"
                            srcDoc={visualizationHtml}
                            title="Code Visualization"
                            sandbox="allow-scripts"
                        />
                    ) : (
                        <div className="placeholder">
                            <span className="placeholder-icon">🎨</span>
                            <p>Your code visualization will appear here</p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

const root = createRoot(document.getElementById('root'));
root.render(<App />);
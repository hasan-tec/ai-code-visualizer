import React, { useState, useRef, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { GoogleGenAI } from "@google/genai";

const App = () => {
    const [userInput, setUserInput] = useState('');
    const [chatHistory, setChatHistory] = useState([]);
    const [visualizationHtml, setVisualizationHtml] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');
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
            
            const systemInstruction = `You are an expert creative developer specializing in P5.js. Your task is to take a user's code snippet and generate a single, self-contained HTML file. This file must use P5.js to create a visual, animated explanation of the code.

- The HTML file MUST include the P5.js library from the CDN: <script src="https://cdnjs.cloudflare.com/ajax/libs/p5.js/1.9.0/p5.min.js"></script>.
- It MUST contain a <div id="canvas-container"></div> where the P5.js canvas will be placed. The canvas should be created inside this div.
- The P5.js sketch (setup() and draw() functions) should be inside a <script> tag.
- The visualization should be clear, aesthetically pleasing, and directly relate to the logic of the user's code. Add CSS to make the background dark and text light.
- The animation should, where possible, illustrate the code's execution step-by-step.
- Add comments in the generated P5.js code to explain which part of the visualization corresponds to which part of the original code.
- The output must be ONLY the raw HTML code for the visualization. Do not wrap it in markdown backticks or any other text.`;

            const response = await ai.models.generateContent({
                model: 'gemini-2.5-pro',
                contents: userInput,
                config: {
                    systemInstruction: systemInstruction,
                }
            });
            
            const generatedHtml = response.text;
            
            if (!generatedHtml || !generatedHtml.includes('</html>')) {
                throw new Error("The AI did not return a valid HTML response. Please try rephrasing your request.");
            }
            
            setVisualizationHtml(generatedHtml);
            // Optionally add a model response to chat if needed in future
            // setChatHistory(prev => [...prev, { role: 'model', content: "Here is your visualization." }]);

        } catch (err) {
            console.error(err);
            setError(err.message || 'An unexpected error occurred. Please try again.');
            setVisualizationHtml(''); // Clear previous visualization on error
        } finally {
            setIsLoading(false);
            setUserInput('');
        }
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
                <div className="visualization-container" aria-live="polite">
                    {visualizationHtml ? (
                        <iframe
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
/**
 * QuestionSystem.js
 * Manages the Arabic educational quiz popups, 15s timer, randomized non-repeating questions,
 * and high-fidelity RTL HTML overlays with frosted glass glassmorphism styling.
 */
export default class QuestionSystem {
    /**
     * @param {Game} gameReference - Reference to the core Game instance
     */
    constructor(gameReference) {
        this.game = gameReference;
        this.allQuestions = [];
        this.questionPool = []; // For randomized non-repeating selection
        this.currentQuestion = null;
        this.selectedChoiceIndex = null;
        this.hasAnswered = false;
        
        // Timer properties
        this.timerValue = 15;
        this.timerInterval = null;

        // Overlay DOM Element reference
        this.overlayElement = null;

        // Load the questions from questions.json
        this.loadQuestions();
        // Inject custom styles for the RTL quiz popup
        this.injectStyles();
    }

    /**
     * Load questions from questions.json once and cache them
     */
    async loadQuestions() {
        try {
            const response = await fetch('./questions.json');
            if (!response.ok) {
                throw new Error(`Failed to fetch questions.json: ${response.statusText}`);
            }
            this.allQuestions = await response.json();
            this.refillQuestionPool();
            console.log("QuestionSystem: Successfully loaded and cached", this.allQuestions.length, "questions.");
        } catch (error) {
            console.error("QuestionSystem Error loading questions:", error);
            // Fallback questions to guarantee gameplay resilience
            this.allQuestions = [
                {
                    "id": 1,
                    "topic": "المفعول به",
                    "difficulty": "Easy",
                    "question": "ما هو المفعول به في جملة: «كَتَبَ التِّلْمِيذُ الدَّرْسَ»؟",
                    "choices": ["التِّلْمِيذُ", "الدَّرْسَ", "كَتَبَ", "في الدفترِ"],
                    "correctAnswer": "الدَّرْسَ",
                    "explanation": "«الدَّرْسَ» هو الاسم المنصوب الذي وقع عليه فعل الفاعل وهو كتابة التلميذ."
                }
            ];
            this.refillQuestionPool();
        }
    }

    /**
     * Shuffles and refills the questions pool to ensure non-repeating random order
     */
    refillQuestionPool() {
        this.questionPool = [...this.allQuestions];
        // Fisher-Yates Shuffle
        for (let i = this.questionPool.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [this.questionPool[i], this.questionPool[j]] = [this.questionPool[j], this.questionPool[i]];
        }
    }

    /**
     * Gets a random question without repeating until all are used
     */
    getNextQuestion() {
        if (this.questionPool.length === 0) {
            this.refillQuestionPool();
        }
        return this.questionPool.pop();
    }

    /**
     * Inject gorgeous, responsive RTL Arabic styles for the quiz modal
     */
    injectStyles() {
        const styleId = 'arabic-quiz-styles';
        if (document.getElementById(styleId)) return;

        const style = document.createElement('style');
        style.id = styleId;
        style.textContent = `
            /* Frosted glass backdrop overlay */
            .quiz-backdrop {
                position: absolute;
                top: 0;
                left: 0;
                width: 100%;
                height: 100%;
                background-color: rgba(2, 6, 23, 0.88);
                backdrop-filter: blur(12px);
                -webkit-backdrop-filter: blur(12px);
                z-index: 100;
                display: flex;
                justify-content: center;
                align-items: center;
                padding: 20px;
                box-sizing: border-box;
                opacity: 0;
                transition: opacity 0.3s ease-out;
                direction: rtl; /* Right to Left direction */
            }

            .quiz-backdrop.active {
                opacity: 1;
            }

            /* Main Quiz Card Frame with Islamic Arabesque pattern details */
            .quiz-card {
                width: 100%;
                max-width: 520px;
                background: linear-gradient(135deg, #090d16 0%, #030712 100%);
                border: 2px solid #f59e0b; /* Amber/gold border */
                box-shadow: 0 0 50px rgba(245, 158, 11, 0.15), inset 0 0 20px rgba(255, 255, 255, 0.05);
                border-radius: 8px;
                padding: 30px;
                box-sizing: border-box;
                position: relative;
                transform: scale(0.9) translateY(20px);
                transition: transform 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
                color: #f1f5f9;
                font-family: 'Inter', 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
            }

            .quiz-backdrop.active .quiz-card {
                transform: scale(1) translateY(0);
            }

            /* Arabic Header with decorative icons */
            .quiz-header {
                display: flex;
                justify-content: space-between;
                align-items: center;
                border-bottom: 1px solid rgba(245, 158, 11, 0.25);
                padding-bottom: 15px;
                margin-bottom: 20px;
            }

            .quiz-title-group {
                display: flex;
                align-items: center;
                gap: 12px;
            }

            .quiz-title-icon {
                font-size: 24px;
                color: #f59e0b;
                animation: pulseGlow 2s infinite alternate;
            }

            .quiz-title {
                font-size: 20px;
                font-weight: 700;
                color: #ffffff;
                letter-spacing: 0.5px;
                margin: 0;
            }

            /* Badges for topic and difficulty */
            .quiz-badges {
                display: flex;
                gap: 8px;
                align-items: center;
            }

            .badge-quiz {
                padding: 4px 10px;
                font-size: 11px;
                font-weight: 700;
                border-radius: 4px;
                text-transform: uppercase;
                border: 1px solid currentColor;
            }

            .badge-topic {
                background-color: rgba(16, 185, 129, 0.1);
                color: #34d399; /* Emerald */
            }

            .badge-difficulty-easy {
                background-color: rgba(56, 189, 248, 0.1);
                color: #38bdf8; /* Blue */
            }

            .badge-difficulty-medium {
                background-color: rgba(245, 158, 11, 0.1);
                color: #fbbf24; /* Amber */
            }

            .badge-difficulty-hard {
                background-color: rgba(239, 68, 68, 0.1);
                color: #f87171; /* Red */
            }

            /* Circular / Bar Timer HUD */
            .quiz-timer-container {
                display: flex;
                align-items: center;
                gap: 8px;
                background-color: rgba(15, 23, 42, 0.6);
                padding: 6px 14px;
                border-radius: 50px;
                border: 1px solid rgba(255, 255, 255, 0.05);
            }

            .timer-icon {
                color: #f59e0b;
                font-weight: bold;
            }

            .timer-text {
                font-family: 'JetBrains Mono', monospace;
                font-weight: 700;
                font-size: 14px;
                color: #fbbf24;
            }

            .timer-warn {
                color: #ef4444 !important;
                animation: timerFlash 0.5s infinite alternate;
            }

            /* Question statement block */
            .quiz-question-box {
                background-color: rgba(15, 23, 42, 0.7);
                border: 1px solid rgba(245, 158, 11, 0.15);
                border-radius: 6px;
                padding: 20px;
                margin-bottom: 22px;
                text-align: center;
                box-shadow: inset 0 2px 8px rgba(0, 0, 0, 0.3);
            }

            .quiz-question-text {
                font-size: 18px;
                font-weight: 600;
                line-height: 1.6;
                color: #f8fafc;
                margin: 0;
            }

            /* Choices Grid */
            .quiz-choices-grid {
                display: grid;
                grid-template-columns: 1fr;
                gap: 12px;
                margin-bottom: 24px;
            }

            .choice-btn {
                background-color: rgba(30, 41, 59, 0.45);
                border: 1px solid rgba(255, 255, 255, 0.08);
                color: #cbd5e1;
                padding: 14px 20px;
                border-radius: 6px;
                font-size: 15px;
                font-weight: 500;
                cursor: pointer;
                text-align: right;
                transition: all 0.2s cubic-bezier(0.16, 1, 0.3, 1);
                display: flex;
                align-items: center;
                justify-content: space-between;
                outline: none;
            }

            .choice-btn:hover {
                background-color: rgba(30, 41, 59, 0.85);
                color: #ffffff;
                border-color: rgba(245, 158, 11, 0.35);
                transform: translateX(-4px);
            }

            .choice-btn.selected {
                background-color: rgba(245, 158, 11, 0.12);
                color: #f59e0b;
                border-color: #f59e0b;
                box-shadow: 0 0 12px rgba(245, 158, 11, 0.15);
                font-weight: 700;
            }

            .choice-btn.selected::after {
                content: '✦';
                color: #f59e0b;
                font-size: 14px;
            }

            /* Choice States after confirmation */
            .choice-btn.correct {
                background-color: rgba(16, 185, 129, 0.15) !important;
                color: #34d399 !important;
                border-color: #10b981 !important;
                font-weight: 700;
            }

            .choice-btn.correct::after {
                content: '✅' !important;
                font-size: 14px;
            }

            .choice-btn.wrong {
                background-color: rgba(239, 68, 68, 0.15) !important;
                color: #f87171 !important;
                border-color: #ef4444 !important;
                text-decoration: line-through;
            }

            .choice-btn.wrong::after {
                content: '❌' !important;
                font-size: 14px;
            }

            .choice-btn:disabled {
                cursor: not-allowed;
                pointer-events: none;
            }

            /* Feedback Box (Explanation) */
            .quiz-feedback-box {
                background-color: #0f172a;
                border-radius: 6px;
                border: 1px dashed rgba(245, 158, 11, 0.3);
                padding: 16px 20px;
                margin-bottom: 24px;
                display: none;
                animation: slideDown 0.3s ease-out;
            }

            .feedback-header {
                font-size: 16px;
                font-weight: 700;
                margin-bottom: 8px;
            }

            .feedback-text {
                font-size: 13.5px;
                line-height: 1.6;
                color: #94a3b8;
                margin: 0;
            }

            /* Bottom Action Row */
            .quiz-actions {
                display: flex;
                gap: 14px;
            }

            .quiz-btn {
                flex: 1;
                padding: 14px;
                font-size: 14px;
                font-weight: 700;
                border-radius: 6px;
                cursor: pointer;
                transition: all 0.2s cubic-bezier(0.16, 1, 0.3, 1);
                border: none;
                outline: none;
                text-align: center;
            }

            .quiz-btn-confirm {
                background-color: #f59e0b;
                color: #020617;
                box-shadow: 0 4px 14px rgba(245, 158, 11, 0.35);
            }

            .quiz-btn-confirm:hover:not(:disabled) {
                background-color: #fbbf24;
                transform: translateY(-2px);
                box-shadow: 0 6px 18px rgba(245, 158, 11, 0.5);
            }

            .quiz-btn-confirm:disabled {
                background-color: #1e293b;
                color: #475569;
                box-shadow: none;
                cursor: not-allowed;
            }

            .quiz-btn-close {
                background-color: rgba(30, 41, 59, 0.8);
                color: #cbd5e1;
                border: 1px solid #334155;
            }

            .quiz-btn-close:hover:not(:disabled) {
                background-color: #334155;
                color: #ffffff;
                transform: translateY(-2px);
            }

            .quiz-btn-close:disabled {
                background-color: rgba(15, 23, 42, 0.4);
                color: #334155;
                border-color: rgba(51, 65, 85, 0.3);
                cursor: not-allowed;
            }

            /* Animations */
            @keyframes pulseGlow {
                from { text-shadow: 0 0 4px rgba(245, 158, 11, 0.3); }
                to { text-shadow: 0 0 12px rgba(245, 158, 11, 0.8); }
            }

            @keyframes timerFlash {
                from { opacity: 0.6; }
                to { opacity: 1; }
            }

            @keyframes slideDown {
                from { opacity: 0; transform: translateY(-10px); }
                to { opacity: 1; transform: translateY(0); }
            }
        `;
        document.head.appendChild(style);
    }

    /**
     * Trigger and present the gorgeous educational question popup
     */
    showQuestionPopup(onCompleteCallback) {
        // Double-check loading was done
        if (this.allQuestions.length === 0) {
            console.warn("Question database is empty, resuming simulation immediately.");
            if (onCompleteCallback) onCompleteCallback();
            return;
        }

        this.onComplete = onCompleteCallback;
        this.currentQuestion = this.getNextQuestion();
        this.selectedChoiceIndex = null;
        this.hasAnswered = false;
        this.timerValue = 15;

        // Build container
        this.createOverlayDOM();
        
        // Darken backdrop and scale card
        setTimeout(() => {
            if (this.overlayElement) {
                this.overlayElement.classList.add('active');
            }
        }, 30);

        // Play alert audio sweep representing check-in gate
        this.playAlertSound();

        // Start countdown timer
        this.startTimer();
    }

    /**
     * Creates and mounts the quiz DOM structure inside the game-container
     */
    createOverlayDOM() {
        // Prevent duplicate overlays
        this.removeOverlayDOM();

        const q = this.currentQuestion;
        
        // Define difficulty localized label and class
        let diffLabel = "سهل";
        let diffClass = "badge-difficulty-easy";
        if (q.difficulty === "Medium") {
            diffLabel = "متوسط";
            diffClass = "badge-difficulty-medium";
        } else if (q.difficulty === "Hard") {
            diffLabel = "صعب";
            diffClass = "badge-difficulty-hard";
        }

        const backdrop = document.createElement('div');
        backdrop.className = 'quiz-backdrop';
        backdrop.id = 'quiz-modal-backdrop';

        const card = document.createElement('div');
        card.className = 'quiz-card';

        // 1. Header Row
        const header = document.createElement('div');
        header.className = 'quiz-header';
        
        const titleGroup = document.createElement('div');
        titleGroup.className = 'quiz-title-group';
        
        const icon = document.createElement('span');
        icon.className = 'quiz-title-icon';
        icon.innerHTML = '🕌';
        
        const title = document.createElement('h2');
        title.className = 'quiz-title';
        title.textContent = 'سؤال التحدي النحوي';
        
        titleGroup.appendChild(icon);
        titleGroup.appendChild(title);

        const badges = document.createElement('div');
        badges.className = 'quiz-badges';

        const topicBadge = document.createElement('span');
        topicBadge.className = 'badge-quiz badge-topic';
        topicBadge.textContent = q.topic;

        const diffBadge = document.createElement('span');
        diffBadge.className = `badge-quiz ${diffClass}`;
        diffBadge.textContent = diffLabel;

        badges.appendChild(topicBadge);
        badges.appendChild(diffBadge);

        const timerContainer = document.createElement('div');
        timerContainer.className = 'quiz-timer-container';
        
        const tIcon = document.createElement('span');
        tIcon.className = 'timer-icon';
        tIcon.textContent = '⏱';
        
        const tText = document.createElement('span');
        tText.className = 'timer-text';
        tText.id = 'quiz-timer-counter';
        tText.textContent = `${this.timerValue} ث`;

        timerContainer.appendChild(tIcon);
        timerContainer.appendChild(tText);

        header.appendChild(titleGroup);
        header.appendChild(badges);
        header.appendChild(timerContainer);

        // 2. Question Statement
        const questionBox = document.createElement('div');
        questionBox.className = 'quiz-question-box';
        
        const qText = document.createElement('p');
        qText.className = 'quiz-question-text';
        qText.textContent = q.question;
        questionBox.appendChild(qText);

        // 3. Choices
        const choicesGrid = document.createElement('div');
        choicesGrid.className = 'quiz-choices-grid';

        q.choices.forEach((choice, idx) => {
            const btn = document.createElement('button');
            btn.className = 'choice-btn';
            btn.id = `choice-btn-${idx}`;
            
            // Render beautiful option bullet
            const numBullets = ['أ', 'ب', 'ج', 'د'];
            btn.innerHTML = `<span>${numBullets[idx]} - ${choice}</span>`;
            
            btn.addEventListener('click', () => {
                if (this.hasAnswered) return;
                this.selectChoice(idx);
            });

            choicesGrid.appendChild(btn);
        });

        // 4. Feedback Explanation Box
        const feedbackBox = document.createElement('div');
        feedbackBox.className = 'quiz-feedback-box';
        feedbackBox.id = 'quiz-feedback-explanation';

        const feedHeader = document.createElement('div');
        feedHeader.className = 'feedback-header';
        feedHeader.id = 'feedback-status-header';

        const feedText = document.createElement('p');
        feedText.className = 'feedback-text';
        feedText.id = 'feedback-explanation-desc';

        feedbackBox.appendChild(feedHeader);
        feedbackBox.appendChild(feedText);

        // 5. Actions
        const actions = document.createElement('div');
        actions.className = 'quiz-actions';

        const btnConfirm = document.createElement('button');
        btnConfirm.className = 'quiz-btn quiz-btn-confirm';
        btnConfirm.id = 'quiz-btn-confirm';
        btnConfirm.textContent = 'تأكيد الإجابة';
        btnConfirm.disabled = true; // Disabled until choice is selected

        btnConfirm.addEventListener('click', () => {
            this.confirmAnswer();
        });

        const btnClose = document.createElement('button');
        btnClose.className = 'quiz-btn quiz-btn-close';
        btnClose.id = 'quiz-btn-close';
        btnClose.textContent = 'متابعة المغامرة';
        btnClose.disabled = true; // Disabled until question is answered

        btnClose.addEventListener('click', () => {
            this.closeAndResume();
        });

        actions.appendChild(btnClose);
        actions.appendChild(btnConfirm);

        // Assemble
        card.appendChild(header);
        card.appendChild(questionBox);
        card.appendChild(choicesGrid);
        card.appendChild(feedbackBox);
        card.appendChild(actions);

        backdrop.appendChild(card);

        // Mount to document inside #game-container
        const gameContainer = document.getElementById('game-container');
        if (gameContainer) {
            gameContainer.appendChild(backdrop);
            this.overlayElement = backdrop;
        } else {
            document.body.appendChild(backdrop);
            this.overlayElement = backdrop;
        }
    }

    /**
     * Handle option selection highlights
     */
    selectChoice(index) {
        this.selectedChoiceIndex = index;
        
        // Remove active class from all
        for (let i = 0; i < 4; i++) {
            const btn = document.getElementById(`choice-btn-${i}`);
            if (btn) btn.classList.remove('selected');
        }

        // Add to active
        const selectedBtn = document.getElementById(`choice-btn-${index}`);
        if (selectedBtn) {
            selectedBtn.classList.add('selected');
        }

        // Enable confirm button
        const confirmBtn = document.getElementById('quiz-btn-confirm');
        if (confirmBtn) {
            confirmBtn.disabled = false;
        }
    }

    /**
     * Start the 15 seconds ticking countdown interval
     */
    startTimer() {
        this.timerInterval = setInterval(() => {
            this.timerValue -= 1;
            
            const counter = document.getElementById('quiz-timer-counter');
            if (counter) {
                counter.textContent = `${this.timerValue} ث`;
                
                // Red Warning style for final 4 seconds
                if (this.timerValue <= 4) {
                    counter.classList.add('timer-warn');
                    this.playTickSound();
                }
            }

            if (this.timerValue <= 0) {
                clearInterval(this.timerInterval);
                this.timerExpired();
            }
        }, 1000);
    }

    /**
     * Time runs out completely
     */
    timerExpired() {
        this.hasAnswered = true;
        
        // Turn timer red
        const counter = document.getElementById('quiz-timer-counter');
        if (counter) {
            counter.textContent = "انتهى الوقت!";
            counter.classList.add('timer-warn');
        }

        // Lock all option buttons
        for (let i = 0; i < 4; i++) {
            const btn = document.getElementById(`choice-btn-${i}`);
            if (btn) btn.disabled = true;
        }

        // Disable confirm
        const confirmBtn = document.getElementById('quiz-btn-confirm');
        if (confirmBtn) confirmBtn.disabled = true;

        // Deduct life
        this.game.lives -= 1;
        this.game.playHitSound();
        if (this.game.player) {
            this.game.player.triggerHit();
        }

        // Visual highlights of correct answer
        const q = this.currentQuestion;
        const correctIdx = q.choices.indexOf(q.correctAnswer);
        const correctBtn = document.getElementById(`choice-btn-${correctIdx}`);
        if (correctBtn) {
            correctBtn.classList.add('correct');
        }

        // Display explanation
        const feedback = document.getElementById('quiz-feedback-explanation');
        const feedHeader = document.getElementById('feedback-status-header');
        const feedText = document.getElementById('feedback-explanation-desc');
        
        if (feedback && feedHeader && feedText) {
            feedback.style.display = 'block';
            feedHeader.style.color = '#ef4444'; // Red
            feedHeader.textContent = "❌ انتهى الوقت!";
            feedText.innerHTML = `<strong>الإجابة الصحيحة هي:</strong> ${q.correctAnswer}<br><br><strong>توضيح:</strong> ${q.explanation}`;
        }

        // Check if game over
        this.checkGameOverState();

        // Enable close and trigger automatic close/resume after 2 seconds
        const closeBtn = document.getElementById('quiz-btn-close');
        if (closeBtn) {
            closeBtn.disabled = false;
        }

        setTimeout(() => {
            this.closeAndResume();
        }, 2200);
    }

    /**
     * Handle user click on confirm button to validate choice
     */
    confirmAnswer() {
        if (this.selectedChoiceIndex === null || this.hasAnswered) return;
        
        clearInterval(this.timerInterval);
        this.hasAnswered = true;

        // Lock confirm & choices
        const confirmBtn = document.getElementById('quiz-btn-confirm');
        if (confirmBtn) confirmBtn.disabled = true;

        for (let i = 0; i < 4; i++) {
            const btn = document.getElementById(`choice-btn-${i}`);
            if (btn) btn.disabled = true;
        }

        const q = this.currentQuestion;
        const selectedText = q.choices[this.selectedChoiceIndex];
        const isCorrect = selectedText === q.correctAnswer;

        const feedback = document.getElementById('quiz-feedback-explanation');
        const feedHeader = document.getElementById('feedback-status-header');
        const feedText = document.getElementById('feedback-explanation-desc');

        if (feedback && feedHeader && feedText) {
            feedback.style.display = 'block';
        }

        if (isCorrect) {
            // ✅ CORRECT ANSWER
            // Award score bonus
            const bonus = 500;
            this.game.points += bonus;
            
            // Style selected option as correct
            const selectedBtn = document.getElementById(`choice-btn-${this.selectedChoiceIndex}`);
            if (selectedBtn) {
                selectedBtn.classList.remove('selected');
                selectedBtn.classList.add('correct');
            }

            if (feedHeader && feedText) {
                feedHeader.style.color = '#10b981'; // Green
                feedHeader.textContent = "✅ أحسنت! إجابة صحيحة";
                feedText.innerHTML = `<strong>جائزة المعرفة:</strong> تم إضافة +500 نقطة إلى رصيدك!<br><br><strong>توضيح القواعد:</strong> ${q.explanation}`;
            }

            // Play rewarding chime sound
            this.playRewardSound();
        } else {
            // ❌ WRONG ANSWER
            // Deduct life
            this.game.lives -= 1;
            this.game.playHitSound();
            if (this.game.player) {
                this.game.player.triggerHit();
            }

            // Style selected as wrong, and correct option as correct
            const selectedBtn = document.getElementById(`choice-btn-${this.selectedChoiceIndex}`);
            if (selectedBtn) {
                selectedBtn.classList.remove('selected');
                selectedBtn.classList.add('wrong');
            }

            const correctIdx = q.choices.indexOf(q.correctAnswer);
            const correctBtn = document.getElementById(`choice-btn-${correctIdx}`);
            if (correctBtn) {
                correctBtn.classList.add('correct');
            }

            if (feedHeader && feedText) {
                feedHeader.style.color = '#ef4444'; // Red
                feedHeader.textContent = "❌ إجابة خاطئة";
                feedText.innerHTML = `<strong>الإجابة الصحيحة هي:</strong> ${q.correctAnswer}<br><br><strong>توضيح القواعد:</strong> ${q.explanation}`;
            }

            // Check if game over
            this.checkGameOverState();

            // Auto-close wrong answers after 2 seconds as requested by "Resume game after 2 seconds"
            setTimeout(() => {
                this.closeAndResume();
            }, 2200);
        }

        // Enable close button
        const closeBtn = document.getElementById('quiz-btn-close');
        if (closeBtn) {
            closeBtn.disabled = false;
        }
    }

    /**
     * If lives dropped to 0, trigger Game Over sequence
     */
    checkGameOverState() {
        if (this.game.lives <= 0) {
            this.game.lives = 0;
            // Delay game over trigger so they see explanation card first, then close and show gameover
        }
    }

    /**
     * Gracefully close the popup and resume the game loop
     */
    closeAndResume() {
        if (!this.hasAnswered) return; // Prevent skipping
        clearInterval(this.timerInterval);

        if (this.overlayElement) {
            this.overlayElement.classList.remove('active');
            
            // Wait for fadeout transition to complete
            setTimeout(() => {
                this.removeOverlayDOM();
                
                // If lives reached 0 during quiz, trigger game over on close
                if (this.game.lives <= 0) {
                    this.game.triggerGameOver();
                } else {
                    // Call completion callback to resume
                    if (this.onComplete) {
                        this.onComplete();
                    }
                }
            }, 300);
        }
    }

    /**
     * Safely unmount and clean up overlay elements
     */
    removeOverlayDOM() {
        const existing = document.getElementById('quiz-modal-backdrop');
        if (existing) {
            existing.remove();
        }
        this.overlayElement = null;
    }

    /**
     * Synthesize ticking audio warning for low timer
     */
    playTickSound() {
        if (this.game.uiManager && this.game.uiManager.soundMuted) return;
        try {
            const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
            const osc = audioCtx.createOscillator();
            const gain = audioCtx.createGain();
            osc.connect(gain);
            gain.connect(audioCtx.destination);
            
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(800, audioCtx.currentTime);
            gain.gain.setValueAtTime(0.08, audioCtx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.08);
            
            osc.start();
            osc.stop(audioCtx.currentTime + 0.08);
        } catch (e) {}
    }

    /**
     * Synthesize checkpoint gate entry alert chime
     */
    playAlertSound() {
        if (this.game.uiManager && this.game.uiManager.soundMuted) return;
        try {
            const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
            const osc = audioCtx.createOscillator();
            const gain = audioCtx.createGain();
            osc.connect(gain);
            gain.connect(audioCtx.destination);

            osc.type = 'sine';
            osc.frequency.setValueAtTime(261.63, audioCtx.currentTime); // C4
            osc.frequency.setValueAtTime(523.25, audioCtx.currentTime + 0.12); // C5
            
            gain.gain.setValueAtTime(0.15, audioCtx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.45);
            
            osc.start();
            osc.stop(audioCtx.currentTime + 0.45);
        } catch (e) {}
    }

    /**
     * Synthesize positive correct answer reward chime
     */
    playRewardSound() {
        if (this.game.uiManager && this.game.uiManager.soundMuted) return;
        try {
            const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
            const osc = audioCtx.createOscillator();
            const gain = audioCtx.createGain();
            osc.connect(gain);
            gain.connect(audioCtx.destination);

            osc.type = 'triangle';
            osc.frequency.setValueAtTime(523.25, audioCtx.currentTime); // C5
            osc.frequency.setValueAtTime(659.25, audioCtx.currentTime + 0.1); // E5
            osc.frequency.setValueAtTime(783.99, audioCtx.currentTime + 0.2); // G5
            osc.frequency.setValueAtTime(1046.50, audioCtx.currentTime + 0.3); // C6

            gain.gain.setValueAtTime(0.2, audioCtx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.65);

            osc.start();
            osc.stop(audioCtx.currentTime + 0.65);
        } catch (e) {}
    }
}

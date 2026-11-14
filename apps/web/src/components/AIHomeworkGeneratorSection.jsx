import React, { useState } from 'react';
import { Sparkles, Copy, FileText, Check, Bot } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import IntegratedAiChat from '@/components/integrated-ai-chat';
import { useHomeworkGeneration } from '@/hooks/useHomeworkGeneration';
import HomeworkCreationModal from './HomeworkCreationModal';
import { toast } from 'sonner';

const AIHomeworkGeneratorSection = ({ currentTopic, currentSubject }) => {
  const [difficulty, setDifficulty] = useState('Medium');
  const [questionType, setQuestionType] = useState('Mixed');
  const [questionCount, setQuestionCount] = useState('5');
  const [copied, setCopied] = useState(false);
  
  const { fetchLatestAiHomework, parseAiHomework, loading } = useHomeworkGeneration();
  const [parsedData, setParsedData] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const topicName = currentTopic ? currentTopic.topic_name : 'General Curriculum';
  
  const generatedPrompt = `Generate a homework assignment for the topic: "${topicName}". 
Difficulty: ${difficulty}
Question Types: ${questionType}
Number of Questions: ${questionCount}

Please follow this strict format:
TITLE: [suggest a title]
LEARNING OBJECTIVES: [list objectives]
QUESTIONS:
[numbered list of questions]
ANSWER KEY:
[numbered list of answers with explanations]`;

  const copyPrompt = () => {
    navigator.clipboard.writeText(generatedPrompt);
    setCopied(true);
    toast.success('Prompt copied to clipboard!');
    setTimeout(() => setCopied(false), 2000);
  };

  const handleExtractHomework = async () => {
    const rawText = await fetchLatestAiHomework();
    if (!rawText) {
      toast.error('Could not find a valid homework format in the recent chat history. Make sure the AI has generated the assignment.');
      return;
    }

    const parsed = parseAiHomework(rawText);
    if (parsed) {
      setParsedData(parsed);
      setIsModalOpen(true);
    } else {
      toast.error('Failed to parse homework format. Please try generating again.');
    }
  };

  return (
    <div className="space-y-6">
      <Card className="bg-card border-border overflow-hidden shadow-lg">
        <CardHeader className="bg-primary/5 border-b border-border pb-4">
          <div className="flex items-center gap-2">
            <Bot className="w-6 h-6 text-primary" />
            <div>
              <CardTitle>AI Curriculum Assistant</CardTitle>
              <CardDescription>Generate standards-aligned homework, teaching aids, and assessments instantly.</CardDescription>
            </div>
          </div>
        </CardHeader>
        
        <CardContent className="p-0">
          <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-border">
            
            {/* Left side: Configurator */}
            <div className="lg:col-span-4 p-6 bg-muted/20 space-y-6">
              <h3 className="font-semibold text-foreground flex items-center gap-2">
                <FileText className="w-4 h-4 text-primary" />
                Assignment Builder
              </h3>
              
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label>Difficulty Level</Label>
                  <Select value={difficulty} onValueChange={setDifficulty}>
                    <SelectTrigger className="bg-background">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Easy">Easy (Recall & Understand)</SelectItem>
                      <SelectItem value="Medium">Medium (Apply & Analyze)</SelectItem>
                      <SelectItem value="Hard">Hard (Evaluate & Create)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                
                <div className="space-y-2">
                  <Label>Question Format</Label>
                  <Select value={questionType} onValueChange={setQuestionType}>
                    <SelectTrigger className="bg-background">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Multiple Choice">Multiple Choice</SelectItem>
                      <SelectItem value="Short Answer">Short Answer</SelectItem>
                      <SelectItem value="Essay">Essay</SelectItem>
                      <SelectItem value="Problem Solving">Problem Solving</SelectItem>
                      <SelectItem value="Mixed">Mixed Format</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Number of Questions</Label>
                  <Select value={questionCount} onValueChange={setQuestionCount}>
                    <SelectTrigger className="bg-background">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="3">3 Questions</SelectItem>
                      <SelectItem value="5">5 Questions</SelectItem>
                      <SelectItem value="10">10 Questions</SelectItem>
                      <SelectItem value="15">15 Questions</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="pt-4 border-t border-border">
                <div className="flex items-center justify-between mb-2">
                  <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Generated Prompt</Label>
                  <Button variant="ghost" size="sm" className="h-6 px-2 text-xs" onClick={copyPrompt}>
                    {copied ? <Check className="w-3 h-3 mr-1 text-success" /> : <Copy className="w-3 h-3 mr-1" />}
                    {copied ? 'Copied' : 'Copy'}
                  </Button>
                </div>
                <div className="bg-background p-3 rounded-md border border-border text-xs font-mono text-muted-foreground whitespace-pre-wrap break-words max-h-32 overflow-y-auto">
                  {generatedPrompt}
                </div>
                <p className="text-[11px] text-muted-foreground mt-2 leading-relaxed">
                  Copy this prompt and paste it into the chat, or modify it to request diagrams, grading rubrics, or lesson plans.
                </p>
              </div>

              <div className="pt-4">
                <Button 
                  onClick={handleExtractHomework} 
                  disabled={loading}
                  className="w-full bg-primary hover:bg-primary/90 text-primary-foreground shadow-md"
                >
                  <Sparkles className="w-4 h-4 mr-2" />
                  {loading ? 'Scanning Chat...' : 'Extract & Create Homework'}
                </Button>
                <p className="text-[11px] text-muted-foreground text-center mt-2">
                  Click after the AI finishes generating to convert the response into an assignment.
                </p>
              </div>
            </div>

            {/* Right side: AI Chat */}
            <div className="lg:col-span-8 bg-background flex flex-col h-[600px]">
              <IntegratedAiChat />
            </div>

          </div>
        </CardContent>
      </Card>

      <HomeworkCreationModal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
        parsedData={parsedData} 
        topicId={currentTopic?.id}
        preSelectedSubject={currentSubject}
      />
    </div>
  );
};

export default AIHomeworkGeneratorSection;
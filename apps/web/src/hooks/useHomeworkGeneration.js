import { useState, useCallback } from 'react';
import pb from '@/lib/pocketbaseClient';
import { toast } from 'sonner';

export const useHomeworkGeneration = () => {
  const [loading, setLoading] = useState(false);

  const fetchLatestAiHomework = useCallback(async () => {
    try {
      setLoading(true);
      const records = await pb.collection('_integratedAiMessages').getList(1, 10, {
        filter: 'role="assistant"',
        sort: '-created',
      });
      
      const assistantMessages = records.items;
      for (const msg of assistantMessages) {
        if (!msg.content || !Array.isArray(msg.content)) continue;
        
        // Find text block in content
        const textBlock = msg.content.find(b => b.type === 'content' || (b.data && typeof b.data.content === 'string'));
        const text = textBlock?.data?.content || textBlock?.text || '';
        
        if (text && text.includes('TITLE:') && text.includes('QUESTIONS:')) {
          return text;
        }
      }
      return null;
    } catch (err) {
      console.error('Error fetching AI messages:', err);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  const parseAiHomework = useCallback((text) => {
    if (!text) return null;
    
    try {
      const titleMatch = text.match(/TITLE:\s*(.*?)(?=\||LEARNING OBJECTIVES:|\n|$)/i);
      const objectivesMatch = text.match(/LEARNING OBJECTIVES:\s*(.*?)(?=\||QUESTIONS:|\n\n|$)/is);
      const questionsMatch = text.match(/QUESTIONS:\s*(.*?)(?=\||ANSWER KEY:|$)/is);
      const answersMatch = text.match(/ANSWER KEY:\s*(.*?)$/is);

      return {
        title: titleMatch ? titleMatch[1].trim() : 'Generated Homework',
        objectives: objectivesMatch ? objectivesMatch[1].trim() : '',
        questions: questionsMatch ? questionsMatch[1].trim() : '',
        answerKey: answersMatch ? answersMatch[1].trim() : ''
      };
    } catch (e) {
      console.error('Error parsing homework:', e);
      return null;
    }
  }, []);

  const formatHomeworkContent = useCallback((parsed) => {
    if (!parsed) return '';
    return `**Learning Objectives:**\n${parsed.objectives}\n\n**Questions:**\n${parsed.questions}`;
  }, []);

  const generateHomeworkTitle = useCallback((topic, difficulty) => {
    return `${topic} - ${difficulty} Level Exercise`;
  }, []);

  return {
    fetchLatestAiHomework,
    parseAiHomework,
    formatHomeworkContent,
    generateHomeworkTitle,
    loading
  };
};

export default useHomeworkGeneration;
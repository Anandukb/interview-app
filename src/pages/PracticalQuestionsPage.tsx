import { useParams } from 'react-router-dom';
import { PracticeLayout } from '../components/PracticeLayout';
import CodeCompiler from '../components/CodeCompiler';
import { renderInlineFormatting } from '../lib/markdown';

const PracticalQuestionsPage = () => {
  const { platform } = useParams<{ platform: string }>();
  return (
    <PracticeLayout kind="practical">
      {(question) => (
        <>
          <p className="mb-4 max-w-[80ch] text-sm leading-relaxed text-fg-muted">
            {renderInlineFormatting(question.questions)}
          </p>
          <CodeCompiler
            questionId={question.id}
            initialCode={question.code}
            answerCode={question.solutionCode}
            hint={question.hint}
            language={platform === 'ts' ? 'typescript' : 'javascript'}
            preview={platform === 'react'}
          />
        </>
      )}
    </PracticeLayout>
  );
};

export default PracticalQuestionsPage;

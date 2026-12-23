import { useParams } from 'react-router-dom';
import { PracticeLayout } from '../components/PracticeLayout';
import { OutputChallenge } from '../components/OutputChallenge';

const OutputPredictionPage = () => {
  const { platform } = useParams<{ platform: string }>();
  return (
    <PracticeLayout kind="output-prediction">
      {(question, goNext) => (
        <div className="lg:min-h-0 lg:overflow-y-auto">
          <OutputChallenge question={question} language={platform} onNext={goNext} />
        </div>
      )}
    </PracticeLayout>
  );
};

export default OutputPredictionPage;

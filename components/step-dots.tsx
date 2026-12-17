export function StepDots({ currentStep }: { currentStep: 1 | 2 | 3 | 4 }) {
  return (
    <div className="flex items-center justify-center gap-5" aria-hidden="true">
      {[1, 2, 3, 4].map((step) => (
        <span
          key={step}
          className={`h-3 w-3 rounded-full transition-colors ${
            step === currentStep ? "bg-[#11944f]" : "bg-[#dfeee4]"
          }`}
        />
      ))}
    </div>
  );
}

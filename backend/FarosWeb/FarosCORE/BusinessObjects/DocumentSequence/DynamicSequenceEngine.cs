using DevExpress.Data.Filtering;
using DevExpress.ExpressApp;
using DevExpress.ExpressApp.DC;
using DevExpress.Xpo;
using FarosCORE;
using System;
using System.Security.Cryptography;
using System.Text;
using System.Text.RegularExpressions;

namespace FarosCore
{
    public static class DynamicSequenceEngine
    {
        private static readonly object _lockObject = new object();

        public static void GenerateRefCode(Session session, CoreEntity targetObject)
        {
            if (session == null || targetObject == null) return;

            Type targetType = targetObject.GetType();

            lock (_lockObject)
            {
                using (UnitOfWork uow = new UnitOfWork(session.DataLayer))
                {
                    EntitySetting setting = uow.FindObject<EntitySetting>(
                        CriteriaOperator.Parse("TargetType = ? and EnableAutoNumbering = true", targetType));

                    if (setting == null || setting.DocumentSequence == null)
                        return;

                    DocumentSequence seq = setting.DocumentSequence;

                    if (string.IsNullOrEmpty(seq.TargetProperty))
                        return;

                    ITypeInfo typeInfo = XafTypesInfo.Instance.FindTypeInfo(targetType);
                    IMemberInfo targetMember = typeInfo?.FindMember(seq.TargetProperty);

                    if (targetMember == null) return;

                    string currentPrefix = CalculatePrefix(seq, typeInfo, targetObject);
                    string currentSuffix = CalculateSuffix(seq, typeInfo, targetObject);

                    var currentValue = targetMember.GetValue(targetObject)?.ToString();

                    // 1. KOLON ZATEN DOLUYSA (Prefix/Suffix Güncellemesi)
                    if (!string.IsNullOrEmpty(currentValue))
                    {
                        string updatedCode = SmartRebuildRecordNo(currentValue, currentPrefix, currentSuffix);
                        if (updatedCode != currentValue)
                        {
                            targetMember.SetValue(targetObject, updatedCode);
                        }
                        return;
                    }

                    // 2. İLK DEFA NUMARA OLUŞTURMA (KOLON BOŞSA)
                    string yearStr = seq.IncludeYear ? DateTime.Now.Year.ToString() : "";
                    int currentNum = seq.CurrentNumber;
                    string formattedNumber = currentNum.ToString("D5");

                    string hashStr = "";
                    if (seq.SecurityHashLength != SecurityHashLength.None)
                    {
                        int length = (int)seq.SecurityHashLength;
                        string rawInput = $"{targetObject.Oid}_{targetType.Name}_{formattedNumber}";
                        hashStr = GenerateDeterministicHash(rawInput, length);
                    }

                    StringBuilder fullCode = new StringBuilder();
                    if (!string.IsNullOrEmpty(currentPrefix)) fullCode.Append(currentPrefix).Append("-");
                    if (!string.IsNullOrEmpty(yearStr)) fullCode.Append(yearStr).Append("-");

                    fullCode.Append(formattedNumber);

                    if (!string.IsNullOrEmpty(hashStr)) fullCode.Append("-").Append(hashStr);
                    if (!string.IsNullOrEmpty(currentSuffix)) fullCode.Append("-").Append(currentSuffix);

                    string generatedCode = fullCode.ToString();

                    targetMember.SetValue(targetObject, generatedCode);
                    seq.CurrentNumber += 1;
                    uow.CommitChanges();
                }
            }
        }

        private static string CalculatePrefix(DocumentSequence seq, ITypeInfo typeInfo, CoreEntity targetObject)
        {
            string prefix = seq.PrefixTemplate ?? "";
            if (!string.IsNullOrEmpty(seq.DynamicPrefixField))
            {
                var prefixMember = typeInfo?.FindMember(seq.DynamicPrefixField);
                var dynPrefixVal = prefixMember?.GetValue(targetObject)?.ToString();

                if (!string.IsNullOrEmpty(dynPrefixVal))
                {
                    prefix = string.IsNullOrEmpty(prefix) ? dynPrefixVal : $"{prefix}-{dynPrefixVal}";
                }
            }
            return prefix;
        }

        private static string CalculateSuffix(DocumentSequence seq, ITypeInfo typeInfo, CoreEntity targetObject)
        {
            string suffix = seq.SuffixTemplate ?? "";
            if (!string.IsNullOrEmpty(seq.DynamicSuffixField))
            {
                var suffixMember = typeInfo?.FindMember(seq.DynamicSuffixField);
                var dynSuffixVal = suffixMember?.GetValue(targetObject)?.ToString();

                if (!string.IsNullOrEmpty(dynSuffixVal))
                {
                    suffix = string.IsNullOrEmpty(suffix) ? dynSuffixVal : $"{suffix}-{dynSuffixVal}";
                }
            }

            if (!string.IsNullOrEmpty(suffix) && seq.WrapSuffixInParentheses)
            {
                suffix = $"({suffix})";
            }

            return suffix;
        }

        private static string SmartRebuildRecordNo(string currentValue, string newPrefix, string newSuffix)
        {
            if (string.IsNullOrEmpty(currentValue)) return currentValue;

            string core = ExtractCoreSequence(currentValue);
            StringBuilder rebuilt = new StringBuilder();

            if (!string.IsNullOrEmpty(newPrefix)) rebuilt.Append(newPrefix).Append("-");
            rebuilt.Append(core);
            if (!string.IsNullOrEmpty(newSuffix)) rebuilt.Append("-").Append(newSuffix);

            return rebuilt.ToString();
        }

        private static string ExtractCoreSequence(string raw)
        {
            if (string.IsNullOrEmpty(raw)) return raw;

            var match = Regex.Match(raw, @"(?:\d{4}-)?\d{3,10}(?:-[A-Za-z0-9]{2,10})?");
            if (match.Success) return match.Value;

            return Regex.Replace(raw, @"-\((.*?)\)$", "").Trim();
        }

        private static string GenerateDeterministicHash(string input, int length)
        {
            if (string.IsNullOrEmpty(input)) input = Guid.NewGuid().ToString();

            using (var sha256 = SHA256.Create())
            {
                byte[] hashBytes = sha256.ComputeHash(Encoding.UTF8.GetBytes(input));
                StringBuilder result = new StringBuilder();
                foreach (byte b in hashBytes)
                {
                    result.Append(b.ToString("X2"));
                }

                string hexString = result.ToString();
                return hexString.Substring(0, Math.Min(length, hexString.Length));
            }
        }
    }
}